import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { AdminPromptInput, narrationFromBody, slugify } from "@/lib/schemas";

export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const p = AdminPromptInput.safeParse(await req.json());
  if (!p.success) return fail("Confira título, categoria e o JSON.");
  const d = p.data;
  let number = d.number ?? null;
  if (d.is_library && !number) {
    const { data: last } = await db().from("mp_prompts").select("number").eq("is_library", true).order("number", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
    number = (last?.number ?? 0) + 1;
  }
  const slug = d.slug || `${number ? String(number).padStart(3, "0") + "-" : ""}${slugify(d.title)}`;
  const palette = d.palette.length ? d.palette : ["#101016", "#ff6a1a", "#ffb13d", "#8b5cf6"];
  const { data, error } = await db().from("mp_prompts").insert({ ...d, slug, number, palette, demo: d.demo ?? null, narration: narrationFromBody(d.body), author_id: d.is_library ? null : a.id })
    .select("id,slug").single();
  if (error) return fail(error.code === "23505" ? "Já existe um prompt com esse slug." : "Não deu para salvar.");
  await audit(a.id, "admin.prompt.create", data.id);
  return Response.json({ ok: true, id: data.id, slug: data.slug });
});
