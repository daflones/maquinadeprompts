import { apiUser, rateLimit } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { COMMUNITY_LOCKED, hasLibrary } from "@/lib/prompts";

export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  if (!hasLibrary(u)) return fail(COMMUNITY_LOCKED, 402);
  if (!rateLimit(`cmt:${u.id}`, 10, 60_000)) return fail("Calma! Espere um pouco para comentar de novo.", 429);
  const { id } = await params;
  const { body } = await req.json() as { body?: string };
  const text = (body ?? "").trim();
  if (text.length < 2 || text.length > 2000) return fail("Comentário entre 2 e 2000 caracteres.");
  const { data, error } = await db().from("mp_comments").insert({ prompt_id: id, user_id: u.id, body: text }).select("id,body,created_at").single();
  if (error) throw error;
  return Response.json({ ok: true, comment: { ...data, user: { name: u.name, avatar_hue: u.avatar_hue }, user_id: u.id } });
});
