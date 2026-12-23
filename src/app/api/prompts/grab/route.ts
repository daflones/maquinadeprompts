import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { COMMUNITY_LOCKED, hasLibrary } from "@/lib/prompts";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  if (!hasLibrary(u)) return fail(COMMUNITY_LOCKED, 402);
  const { id } = await req.json() as { id?: string };
  const { data: p } = await db().from("mp_prompts").select("id,is_library,visibility,available,status,author_id,grabs").eq("id", id ?? "").maybeSingle();
  if (!p || p.is_library || p.visibility !== "community" || p.status !== "active") return fail("Prompt não encontrado.", 404);
  if (!p.available && p.author_id !== u.id) return fail("O autor deixou esse prompt indisponível.", 403);
  const { error } = await db().from("mp_unlocks").insert({ user_id: u.id, prompt_id: p.id, source: "community" });
  if (!error) await db().from("mp_prompts").update({ grabs: (p.grabs ?? 0) + 1 }).eq("id", p.id);
  return Response.json({ ok: true });
});
