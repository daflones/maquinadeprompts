import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { PlanInput } from "@/lib/schemas";

export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const p = PlanInput.safeParse(await req.json());
  if (!p.success) return fail("Confira os campos do plano.");
  const { data, error } = await db().from("mp_plans").insert(p.data).select("id").single();
  if (error) return fail(error.code === "23505" ? "Já existe um plano com esse identificador." : "Não deu para salvar.");
  await audit(a.id, "admin.plan.create", data.id, p.data);
  return Response.json({ ok: true, id: data.id });
});
