import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { ShowcaseInput } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = ShowcaseInput.partial().safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  await db().from("mp_showcase").update(p.data).eq("id", id);
  await audit(a.id, "admin.showcase.update", id);
  return Response.json({ ok: true });
});
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  await db().from("mp_showcase").delete().eq("id", id);
  await audit(a.id, "admin.showcase.delete", id);
  return Response.json({ ok: true });
});
