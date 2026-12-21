import { apiUser, currentUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { canRead, getPromptBySlugOrId } from "@/lib/prompts";
import { MAX_AUDIO_BYTES, audioKind, putAudio, removeMedia, signedUrl } from "@/lib/media";

type Ctx = { params: Promise<{ id: string }> };

/** Baixa a narração pronta (redireciona para URL assinada de 10 min). */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const u = await currentUser();
  if (!u) return fail("Entre na sua conta.", 401);
  const p = await getPromptBySlugOrId((await params).id);
  if (!p || !(await canRead(u, p))) return fail("Sem acesso.", 403);
  if (!p.narration_audio) return fail("Este prompt não tem narração pronta.", 404);
  const ext = p.narration_audio.split(".").pop() ?? "mp3";
  const play = new URL(req.url).searchParams.get("play") === "1";
  const url = await signedUrl(p.narration_audio, 600, play ? undefined : `narracao-${p.slug}.${ext}`);
  return Response.redirect(url, 302);
});

async function ownerOf(id: string) {
  const { data } = await db().from("mp_prompts").select("id,slug,author_id,narration_audio").eq("id", id).maybeSingle();
  return data;
}

/** Envia (ou troca) o .mp3 da narração pronta. Corpo: o arquivo de áudio cru. */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const row = await ownerOf((await params).id);
  if (!row || (row.author_id !== u.id && u.role !== "admin")) return fail("Sem permissão.", 403);
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_AUDIO_BYTES) return fail("Arquivo grande demais (máx. 15 MB).", 413);
  const buf = await req.arrayBuffer();
  if (buf.byteLength < 1000 || buf.byteLength > MAX_AUDIO_BYTES) return fail("Arquivo inválido (máx. 15 MB).");
  const kind = audioKind(new Uint8Array(buf.slice(0, 16)));
  if (!kind) return fail("Envie um áudio .mp3, .wav ou .m4a.");
  const path = `narracoes/${row.id}/${Date.now()}.${kind.ext}`;
  await putAudio(path, buf, kind.type);
  if (row.narration_audio) await removeMedia(row.narration_audio).catch(() => {});
  await db().from("mp_prompts").update({ narration_audio: path, narration_mode: "ready", updated_at: new Date().toISOString() }).eq("id", row.id);
  await audit(u.id, "prompt.audio", row.id, { bytes: buf.byteLength });
  return Response.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const row = await ownerOf((await params).id);
  if (!row || (row.author_id !== u.id && u.role !== "admin")) return fail("Sem permissão.", 403);
  if (row.narration_audio) await removeMedia(row.narration_audio).catch(() => {});
  await db().from("mp_prompts").update({ narration_audio: null, narration_mode: "custom" }).eq("id", row.id);
  return Response.json({ ok: true });
});
