import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { PlanInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = PlanInput.partial().safeParse(await req.json());
  if (!p.success) return fail("Confira os campos do plano.");
  const { error } = await db().from("mp_plans").update({ ...p.data, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail(error.code === "23505" ? "Já existe um plano com esse identificador." : "Não deu para salvar.");
  await audit(a.id, "admin.plan.update", id, p.data);
  return Response.json({ ok: true });
});
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  await db().from("mp_plans").delete().eq("id", id);
  await audit(a.id, "admin.plan.delete", id);
  return Response.json({ ok: true });
});
