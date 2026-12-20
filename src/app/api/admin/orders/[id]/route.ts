import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { syncOrder } from "@/lib/billing";

const Body = z.object({ action: z.enum(["mark_paid", "refund", "cancel", "sync"]) });

export const PATCH = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = Body.safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  const { data: o } = await db().from("mp_orders").select("*").eq("id", id).maybeSingle();
  if (!o) return fail("Pedido não encontrado.", 404);
  const act = p.data.action;
  if (act === "mark_paid") {
    if (o.status === "paid") return fail("Já está pago.");
    const ref = o.provider_ref ?? `manual_${o.id}`;
    if (!o.provider_ref) await db().from("mp_orders").update({ provider_ref: ref }).eq("id", id);
    await db().rpc("mp_mark_paid", { p_ref: ref });
  } else if (act === "refund") {
    if (o.status !== "paid") return fail("Só pedidos pagos podem ser estornados.");
    const { data: u } = await db().from("mp_users").select("credits").eq("id", o.user_id).maybeSingle();
    await db().from("mp_orders").update({ status: "refunded" }).eq("id", id);
    if (u) await db().from("mp_users").update({ credits: Math.max(0, u.credits - o.credits) }).eq("id", o.user_id);
  } else if (act === "cancel") {
    if (o.status === "paid") return fail("Pedido pago: use estornar.");
    await db().from("mp_orders").update({ status: "cancelled" }).eq("id", id);
  } else {
    if (!o.provider_ref || o.provider !== "stripe") return fail("Esse pedido não é da Stripe.");
    await syncOrder(o.provider_ref);
  }
  await audit(a.id, `admin.order.${act}`, id);
  return Response.json({ ok: true });
});
