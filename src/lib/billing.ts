import "server-only";
import { db } from "./db";
import { findMpPayments, getMpPayment, type MpPayment } from "./mercadopago";
import { getMcCharge } from "./mercosulpay";
import { stripe, type StripeSession } from "./stripe";

export type OrderStatus = "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
type Order = { id: string; user_id: string; provider: string; provider_ref: string; method: string; status: OrderStatus; amount_cents: number; credits: number; plan_name: string };

const cents = (reais: number) => Math.round(Number(reais) * 100);

/** Tira os créditos de um pedido pago que foi estornado ou contestado. Só age uma vez por pedido. */
export async function refundOrder(id: string): Promise<boolean> {
  const { data: o } = await db().from("mp_orders").update({ status: "refunded" }).eq("id", id).eq("status", "paid").select("user_id,credits").maybeSingle();
  if (!o) return false;
  const { data: u } = await db().from("mp_users").select("credits").eq("id", o.user_id).maybeSingle();
  if (u) await db().from("mp_users").update({ credits: Math.max(0, u.credits - o.credits) }).eq("id", o.user_id);
  return true;
}

/* A MercosulPay aceita 120 chamadas por minuto na chave inteira. A tela aberta consulta cada cobrança
   no máximo a cada 12 s, e todas juntas no máximo 60 vezes por minuto; o webhook faz o resto. */
const asked = new Map<string, number>();
function mayAsk(ref: string) {
  const now = Date.now();
  for (const [k, t] of asked) if (now - t > 60_000) asked.delete(k);
  if (now - (asked.get(ref) ?? 0) < 12_000 || asked.size >= 60) return false;
  asked.set(ref, now);
  return true;
}

/** O que o gateway diz do pedido agora. Valor diferente do cobrado nunca conta como pago. */
async function askGateway(o: Order): Promise<OrderStatus> {
  if (o.provider === "stripe") {
    const s = await stripe<StripeSession>(`checkout/sessions/${encodeURIComponent(o.provider_ref)}`);
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") return "paid";
    return s.status === "expired" ? "expired" : "pending";
  }
  if (o.provider === "mercosulpay") {
    const c = await getMcCharge(o.provider_ref);
    if (c.status === "completed") return check(o, c.amount);
    return c.status === "refunded" ? "refunded" : c.status === "failed" ? "expired" : "pending";
  }
  if (o.provider === "mercadopago") {
    const list: MpPayment[] = o.method === "pix" ? [await getMpPayment(o.provider_ref)] : await findMpPayments(o.id);
    const mine = list.filter((p) => p.external_reference === o.id);
    const ok = mine.find((p) => p.status === "approved");
    if (ok) return check(o, ok.transaction_amount);
    if (mine.some((p) => p.status === "refunded" || p.status === "charged_back")) return "refunded";
    // No cartão a pessoa pode tentar de novo na mesma página: recusa não encerra o pedido.
    return o.method === "pix" && mine[0]?.status === "cancelled" ? "expired" : "pending";
  }
  return o.status;
}
function check(o: Order, reais: number): OrderStatus {
  if (cents(reais) >= o.amount_cents) return "paid";
  console.error("[billing] valor pago menor que o pedido", o.id);
  return "pending";
}

/** Consulta o gateway e sincroniza o pedido (idempotente).
    `fromGateway`: chamado por webhook ou admin, consulta sempre e também trata estorno. */
export async function syncOrder(ref: string, fromGateway = false): Promise<{ status: OrderStatus; order: Order | null }> {
  const { data } = await db().from("mp_orders").select("*").eq("provider_ref", ref).maybeSingle();
  const order = data as Order | null;
  if (!order) return { status: "failed", order: null };
  if (order.status === "refunded" || (order.status === "paid" && !fromGateway)) return { status: order.status, order };
  if (!fromGateway && order.provider === "mercosulpay" && !mayAsk(ref)) return { status: order.status, order };
  try {
    const now = await askGateway(order);
    if (now === "paid" && order.status !== "paid") await db().rpc("mp_mark_paid", { p_ref: ref });
    else if (now === "refunded" && order.status === "paid") await refundOrder(order.id);
    else if ((now === "expired" || now === "refunded") && order.status === "pending") await db().from("mp_orders").update({ status: now }).eq("id", order.id).eq("status", "pending");
    else return { status: order.status, order };
    return { status: now, order: { ...order, status: now } };
  } catch (e) {
    console.error("[billing] sync", e);
    if (fromGateway) throw e; // o gateway recebe erro e tenta o aviso de novo
  }
  return { status: order.status, order };
}
