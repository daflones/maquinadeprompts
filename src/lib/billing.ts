import "server-only";
import { db } from "./db";
import { stripe, type StripeSession } from "./stripe";

export type OrderStatus = "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";

/** Consulta a sessão na Stripe e sincroniza o pedido (idempotente). */
export async function syncOrder(ref: string): Promise<{ status: OrderStatus; order: Record<string, unknown> | null }> {
  const { data: order } = await db().from("mp_orders").select("*").eq("provider_ref", ref).maybeSingle();
  if (!order) return { status: "failed", order: null };
  if (order.status === "paid" || order.provider !== "stripe") return { status: order.status, order };
  try {
    const s = await stripe<StripeSession>(`checkout/sessions/${encodeURIComponent(ref)}`);
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
      await db().rpc("mp_mark_paid", { p_ref: ref });
      return { status: "paid", order: { ...order, status: "paid" } };
    }
    if (s.status === "expired") {
      await db().from("mp_orders").update({ status: "expired" }).eq("id", order.id).eq("status", "pending");
      return { status: "expired", order };
    }
  } catch (e) { console.error("[billing] sync", e); }
  return { status: order.status, order };
}
