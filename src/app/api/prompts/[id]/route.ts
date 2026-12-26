import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { COMMUNITY_LOCKED, hasLibrary } from "@/lib/prompts";
import { removeVideo, videoVersion } from "@/lib/media";
import { PromptInput, narrationFromBody } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

async function owned(id: string, userId: string, admin: boolean) {
  const { data } = await db().from("mp_prompts").select("id,author_id,is_library,visibility,narration_audio,video_url").eq("id", id).maybeSingle();
  if (!data) return null;
  if (!admin && data.author_id !== userId) return null;
  return data;
}

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { id } = await params;
  const row = await owned(id, u.id, u.role === "admin");
  if (!row) return fail("Sem permissão.", 403);
  const p = PromptInput.partial().safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  if (p.data.visibility === "community" && row.visibility !== "community" && !hasLibrary(u)) return fail(COMMUNITY_LOCKED, 402);
  if (p.data.narration_mode === "ready" && !row.narration_audio) delete p.data.narration_mode;
  await db().from("mp_prompts").update({ ...p.data, ...(p.data.body ? { narration: narrationFromBody(p.data.body) } : {}), updated_at: new Date().toISOString() }).eq("id", id);
  await audit(u.id, "prompt.update", id);
  return Response.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { id } = await params;
  const row = await owned(id, u.id, u.role === "admin");
  if (!row || (row.is_library && u.role !== "admin")) return fail("Sem permissão.", 403);
  await db().from("mp_prompts").delete().eq("id", id);
  const v = videoVersion(id, row.video_url);
  if (v) await removeVideo(id, v).catch(() => {});
  await audit(u.id, "prompt.delete", id);
  return Response.json({ ok: true });
});
