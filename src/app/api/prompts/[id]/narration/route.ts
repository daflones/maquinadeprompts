import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { NarrationInput, bodyWithFalas, narrationFromBody } from "@/lib/schemas";

/** Atualiza as falas do prompt (dono ou admin). Grava no JSON e na coluna narration. */
export const PUT = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { id } = await params;
  const { data: row } = await db().from("mp_prompts").select("id,author_id,body").eq("id", id).maybeSingle();
  if (!row || (row.author_id !== u.id && u.role !== "admin")) return fail("Só quem criou o prompt pode trocar as falas.", 403);
  const p = NarrationInput.safeParse(await req.json());
  if (!p.success) return fail("Confira as falas (1 a 60, até 2000 letras cada).");
  const body = bodyWithFalas(row.body, p.data.falas);
  if (!body) return fail("O conteúdo deste prompt não é um JSON válido. Edite o prompt para corrigir.");
  await db().from("mp_prompts").update({ body, narration: narrationFromBody(body), ...(p.data.narration_mode ? { narration_mode: p.data.narration_mode } : {}), updated_at: new Date().toISOString() }).eq("id", id);
  await audit(u.id, "prompt.narration", id, { falas: p.data.falas.length });
  return Response.json({ ok: true });
});
