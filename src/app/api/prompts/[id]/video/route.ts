import { z } from "zod";
import { apiUser, currentUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { checkUploadedVideo, posterPath, removeVideo, signVideoUpload, signedVideo, videoPath, videoUrls, videoVersion } from "@/lib/media";

type Ctx = { params: Promise<{ id: string }> };

async function find(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db().from("mp_prompts").select("id,author_id,is_library,visibility,status,video_url,poster_url").eq("id", id).maybeSingle();
  return data;
}
/** Vídeo pronto é da comunidade: quem envia é o autor (ou o admin). O acervo é cuidado no painel admin. */
async function editable(id: string) {
  const u = await apiUser(); if (u instanceof Response) return u;
  const row = await find(id);
  if (!row || row.is_library || (row.author_id !== u.id && u.role !== "admin")) return fail("Sem permissão.", 403);
  return { u, row };
}

/** Toca o vídeo (ou mostra a capa, com ?poster=1). Quem enxerga o prompt na comunidade enxerga o vídeo. */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const u = await currentUser(); if (!u) return fail("Entre na sua conta.", 401);
  const row = await find((await params).id);
  const mine = !!row && (row.author_id === u.id || u.role === "admin");
  if (!row || (!mine && (row.status !== "active" || (row.visibility !== "community" && !row.is_library)))) return fail("Vídeo não encontrado.", 404);
  const v = videoVersion(row.id, row.video_url);
  if (!v) return fail("Este prompt não tem vídeo.", 404);
  const poster = new URL(req.url).searchParams.get("poster") === "1";
  const url = await signedVideo(poster ? posterPath(row.id, v) : videoPath(row.id, v), 7200);
  if (!url) return fail("Vídeo não encontrado.", 404);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, max-age=3600" } });
});

/** Passo 1: devolve as URLs para o navegador enviar o MP4 e a capa direto ao armazenamento. */
export const POST = handle(async (_req: Request, { params }: Ctx) => {
  const e = await editable((await params).id); if (e instanceof Response) return e;
  const v = String(Date.now());
  return Response.json({ v, ...(await signVideoUpload(e.row.id, v)) });
});

/** Passo 2: confere o que chegou e só então liga o vídeo ao prompt. */
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const e = await editable((await params).id); if (e instanceof Response) return e;
  const p = z.object({ v: z.string().regex(/^\d{10,16}$/) }).safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  const { v } = p.data; const { row, u } = e;
  const old = videoVersion(row.id, row.video_url);
  if (old === v) return Response.json({ ok: true });
  const c = await checkUploadedVideo(row.id, v);
  if (!c.ok) { await removeVideo(row.id, v).catch(() => {}); return fail("O arquivo não chegou inteiro ou não é um MP4. Tente de novo."); }
  const { error } = await db().from("mp_prompts").update({ ...videoUrls(row.id, v, c.poster), updated_at: new Date().toISOString() }).eq("id", row.id);
  if (error) throw error;
  if (old) await removeVideo(row.id, old).catch(() => {});
  await audit(u.id, "prompt.video", row.id, { bytes: c.size });
  return Response.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const e = await editable((await params).id); if (e instanceof Response) return e;
  const old = videoVersion(e.row.id, e.row.video_url);
  const { error } = await db().from("mp_prompts").update({ video_url: null, poster_url: null }).eq("id", e.row.id);
  if (error) throw error;
  if (old) await removeVideo(e.row.id, old).catch(() => {});
  await audit(e.u.id, "prompt.video.delete", e.row.id);
  return Response.json({ ok: true });
});
