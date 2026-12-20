import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { id } = await req.json() as { id?: string };
  if (!id) return fail("Prompt não informado.");
  const { data, error } = await db().rpc("mp_unlock", { p_user: u.id, p_prompt: id });
  if (error) throw error;
  if (data === "no_credits") return fail("Você não tem créditos. Escolha um pacote para liberar mais estilos.", 402);
  if (data === "not_found") return fail("Estilo não encontrado.", 404);
  if (data === "ok") await audit(u.id, "prompt.unlock", id);
  return Response.json({ ok: true, status: data });
});
