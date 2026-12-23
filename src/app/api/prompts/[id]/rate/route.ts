import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { COMMUNITY_LOCKED, hasLibrary } from "@/lib/prompts";

export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  if (!hasLibrary(u)) return fail(COMMUNITY_LOCKED, 402);
  const { id } = await params;
  const { stars } = await req.json() as { stars?: number };
  if (!stars || stars < 1 || stars > 5) return fail("Nota de 1 a 5.");
  const { error } = await db().rpc("mp_rate", { p_user: u.id, p_prompt: id, p_stars: Math.round(stars) });
  if (error) throw error;
  const { data } = await db().from("mp_prompts").select("rating_avg,rating_count").eq("id", id).single();
  return Response.json({ ok: true, ...data });
});
