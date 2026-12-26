import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { removeVideo, videoVersion } from "@/lib/media";
import { AdminPromptInput, narrationFromBody } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = AdminPromptInput.partial().safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  const patch: Record<string, unknown> = { ...p.data, updated_at: new Date().toISOString() };
  if (p.data.body) patch.narration = narrationFromBody(p.data.body);
  if (p.data.is_library === true && p.data.number === undefined) {
    const { data: cur } = await db().from("mp_prompts").select("number").eq("id", id).maybeSingle();
    if (!cur?.number) {
      const { data: last } = await db().from("mp_prompts").select("number").eq("is_library", true).order("number", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
      patch.number = (last?.number ?? 0) + 1;
    }
  }
  const { error } = await db().from("mp_prompts").update(patch).eq("id", id);
  if (error) return fail(error.code === "23505" ? "Slug já usado." : "Não deu para salvar.");
  await audit(a.id, "admin.prompt.update", id, Object.keys(p.data));
  return Response.json({ ok: true });
});
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const { data: row } = await db().from("mp_prompts").select("video_url").eq("id", id).maybeSingle();
  await db().from("mp_prompts").delete().eq("id", id);
  const v = videoVersion(id, row?.video_url ?? null);
  if (v) await removeVideo(id, v).catch(() => {});
  await audit(a.id, "admin.prompt.delete", id);
  return Response.json({ ok: true });
});
