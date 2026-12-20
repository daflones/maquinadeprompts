import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = z.object({ hidden: z.boolean() }).safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  await db().from("mp_comments").update({ hidden: p.data.hidden }).eq("id", id);
  await audit(a.id, "admin.comment.hide", id, p.data);
  return Response.json({ ok: true });
});
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  await db().from("mp_comments").delete().eq("id", id);
  await audit(a.id, "admin.comment.delete", id);
  return Response.json({ ok: true });
});
