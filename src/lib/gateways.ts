import "server-only";
import { getSetting } from "./db";
import { openAtRest } from "./mq/server";
import { stripeKey } from "./stripe";

export type Method = "card" | "pix";
export type Gateway = "mercadopago" | "mercosulpay" | "stripe";
export type GatewaySettings = { secret?: string; secret_hint?: string; webhook?: string; webhook_hint?: string };
export type PaymentRouting = { pix: Gateway; card: Gateway };
export const DEFAULT_ROUTING: PaymentRouting = { pix: "stripe", card: "stripe" };
export const GATEWAYS_FOR: Record<Method, Gateway[]> = { pix: ["stripe", "mercadopago", "mercosulpay"], card: ["stripe", "mercadopago"] };

const ENV = {
  mercadopago: { secret: "MERCADOPAGO_ACCESS_TOKEN", webhook: "MERCADOPAGO_WEBHOOK_SECRET" },
  mercosulpay: { secret: "MERCOSULPAY_API_KEY", webhook: "MERCOSULPAY_WEBHOOK_SECRET" },
} as const;

/** Credencial salva (cifrada) no painel; se não houver, a do servidor. */
export async function credential(gateway: "mercadopago" | "mercosulpay", field: "secret" | "webhook"): Promise<string | null> {
  const saved = (await getSetting<GatewaySettings | null>(gateway, null))?.[field];
  if (saved) { try { return await openAtRest(saved, "settings"); } catch { /* cai no env */ } }
  return process.env[ENV[gateway][field]] || null;
}

export async function getRouting(): Promise<PaymentRouting> {
  return { ...DEFAULT_ROUTING, ...(await getSetting<Partial<PaymentRouting>>("payments", {})) };
}

export async function isConfigured(g: Gateway) {
  return !!(g === "stripe" ? await stripeKey() : await credential(g, "secret"));
}

/** Gateways a tentar, em ordem: o escolhido no admin e depois a reserva.
    A chave da Stripe no servidor pode ser a do SeekerAI: ela não entra como reserva de outro gateway. */
export async function gatewaysFor(method: Method): Promise<Gateway[]> {
  const chosen = (await getRouting())[method];
  const ready: Gateway[] = [];
  for (const g of [chosen, ...GATEWAYS_FOR[method].filter((x) => x !== chosen)]) if (await isConfigured(g)) ready.push(g);
  const own = ready.filter((g) => g !== "stripe" || g === chosen);
  return own.length ? own : ready;
}
