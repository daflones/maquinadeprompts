import { PromptInput, narrationFromBody, slugify as slug } from "@/lib/schemas";
import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { COMMUNITY_LOCKED, hasLibrary } from "@/lib/prompts";


export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const p = PromptInput.safeParse(await req.json());
  if (!p.success) return fail("Confira título (3+ letras), categoria e o conteúdo do prompt.");
  if (p.data.visibility === "community" && !hasLibrary(u)) return fail(COMMUNITY_LOCKED, 402);
  const palette = p.data.palette.length ? p.data.palette : ["#101016", "#ff6a1a", "#ffb13d", "#8b5cf6"];
  const { data, error } = await db().from("mp_prompts").insert({
    ...p.data, narration_mode: "custom", palette, slug: `c-${slug(p.data.title)}-${crypto.randomUUID().slice(0, 6)}`, author_id: u.id, is_library: false, demo: "community", narration: narrationFromBody(p.data.body),
  }).select("id,slug").single();
  if (error) throw error;
  await db().from("mp_unlocks").insert({ user_id: u.id, prompt_id: data.id, source: "author" });
  await audit(u.id, "prompt.create", data.id);
  return Response.json({ ok: true, id: data.id, slug: data.slug });
});
