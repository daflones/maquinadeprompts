import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, handle } from "@/lib/api";

export const DELETE = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { id } = await params;
  const { data } = await db().from("mp_comments").select("user_id").eq("id", id).maybeSingle();
  if (!data || (data.user_id !== u.id && u.role !== "admin")) return fail("Sem permissão.", 403);
  await db().from("mp_comments").delete().eq("id", id);
  return Response.json({ ok: true });
});
