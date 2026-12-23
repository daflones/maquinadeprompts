import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { credential } from "./gateways";
import { appUrl } from "./stripe";

export type MpPayment = {
  id: number; status: string; status_detail?: string; external_reference?: string | null; transaction_amount: number; currency_id?: string;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } };
};
type Charge = { orderId: string; amountCents: number; title: string; email: string };

export async function mercadopago<T>(path: string, init?: { body?: unknown; idempotency?: string; token?: string }): Promise<T> {
  const token = init?.token ?? await credential("mercadopago", "secret");
  if (!token) throw new Error("Mercado Pago não configurado");
  const res = await fetch(`https://api.mercadopago.com${path}`, {
    method: init?.body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.idempotency ? { "X-Idempotency-Key": init.idempotency } : {}),
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store", signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => ({})) as T & { message?: string };
  if (!res.ok) throw new Error(`mercadopago ${path.split("?")[0]}: ${res.status} ${data.message ?? ""}`);
  return data;
}

const notificationUrl = () => `${appUrl()}/api/mercadopago/webhook`;

/** Cartão: Checkout Pro, com PIX e boleto fora da tela. */
export async function createCardCheckout(c: Charge, ref: string): Promise<string> {
  const back = (state: string) => `${appUrl()}/app/planos?checkout=${state}&session_id=${encodeURIComponent(ref)}`;
  const pref = await mercadopago<{ init_point: string }>("/checkout/preferences", {
    idempotency: c.orderId,
    body: {
      items: [{ id: c.orderId, title: c.title, quantity: 1, currency_id: "BRL", unit_price: c.amountCents / 100, category_id: "virtual_goods" }],
      payer: { email: c.email },
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "bank_transfer" }, { id: "atm" }] },
      back_urls: { success: back("sucesso"), pending: back("sucesso"), failure: back("cancelado") },
      auto_return: "approved",
      external_reference: c.orderId,
      statement_descriptor: "MAQPROMPTS",
      notification_url: notificationUrl(),
    },
  });
  if (!pref.init_point) throw new Error("mercadopago: preferência sem init_point");
  return pref.init_point;
}

export async function createMpPix(c: Charge): Promise<{ ref: string; code: string; image: string | null }> {
  const p = await mercadopago<MpPayment>("/v1/payments", {
    idempotency: c.orderId,
    body: {
      transaction_amount: c.amountCents / 100, description: c.title, payment_method_id: "pix",
      payer: { email: c.email }, external_reference: c.orderId, notification_url: notificationUrl(),
      date_of_expiration: new Date(Date.now() + 60 * 60_000).toISOString().replace("Z", "+00:00"),
    },
  });
  const t = p.point_of_interaction?.transaction_data;
  if (!t?.qr_code) throw new Error("mercadopago: PIX sem código");
  return { ref: String(p.id), code: t.qr_code, image: t.qr_code_base64 ? `data:image/png;base64,${t.qr_code_base64}` : null };
}

export const getMpPayment = (id: string, token?: string) => mercadopago<MpPayment>(`/v1/payments/${encodeURIComponent(id)}`, { token });

/** Todas as tentativas de pagamento de um pedido, da mais nova para a mais antiga. */
export async function findMpPayments(orderId: string): Promise<MpPayment[]> {
  const r = await mercadopago<{ results?: MpPayment[] }>(`/v1/payments/search?sort=date_created&criteria=desc&external_reference=${encodeURIComponent(orderId)}`);
  return r.results ?? [];
}

/** x-signature: ts=...,v1=HMAC-SHA256("id:<data.id>;request-id:<x-request-id>;ts:<ts>;") */
export function verifyMpSignature(headers: Headers, dataId: string, secret: string) {
  const parts = Object.fromEntries((headers.get("x-signature") ?? "").split(",").map((kv) => kv.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const requestId = headers.get("x-request-id");
  const manifest = `id:${dataId.toLowerCase()};${requestId ? `request-id:${requestId};` : ""}ts:${parts.ts};`;
  const a = Buffer.from(createHmac("sha256", secret).update(manifest).digest("hex")), b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
