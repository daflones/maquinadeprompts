import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { credential } from "./gateways";

const BASE = "https://mercosulpay.com/api/public/v1";
export type McCharge = { id: string; status: string; amount: number; reference_id?: string | null; qr_code?: string; qr_code_image?: string | null };

export async function mercosulpay<T>(path: string, init?: { body?: unknown; token?: string }): Promise<T> {
  const token = init?.token ?? await credential("mercosulpay", "secret");
  if (!token) throw new Error("MercosulPay não configurada");
  const res = await fetch(`${BASE}${path}`, {
    method: init?.body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store", signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => null) as (T & { error?: { code?: string; message?: string } }) | null;
  if (!res.ok || !data) throw new Error(`mercosulpay ${path}: ${res.status} ${data?.error?.code ?? ""} ${data?.error?.message ?? ""}`.trim());
  return data;
}

/* Sem payer_document de propósito: ele trava o QR Code naquele CPF. */
export async function createMcPix(c: { orderId: string; amountCents: number; title: string }): Promise<{ ref: string; code: string; image: string | null }> {
  const p = await mercosulpay<McCharge>("/pix/charges", { body: { amount: c.amountCents / 100, description: c.title.slice(0, 200), reference_id: c.orderId } });
  if (!p.id || !p.qr_code) throw new Error("mercosulpay: cobrança sem código PIX");
  return { ref: p.id, code: p.qr_code, image: p.qr_code_image?.startsWith("data:image/") ? p.qr_code_image : null };
}

export const getMcCharge = (id: string) => mercosulpay<McCharge>(`/pix/charges/${encodeURIComponent(id)}`);

/** x-mercosulpay-signature: "sha256=" + HMAC-SHA256(timestamp + "." + corpo bruto) */
export function verifyMcSignature(headers: Headers, raw: string, secret: string) {
  const ts = headers.get("x-mercosulpay-timestamp");
  if (!ts || !(Math.abs(Date.now() / 1000 - Number(ts)) <= 300)) return false;
  const a = Buffer.from("sha256=" + createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex")), b = Buffer.from(headers.get("x-mercosulpay-signature") ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}
