import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSetting } from "./db";
import { openAtRest } from "./mq/server";

export async function stripeKey(): Promise<string | null> {
  const saved = await getSetting<{ secret?: string } | null>("stripe", null);
  if (saved?.secret) { try { return await openAtRest(saved.secret, "settings"); } catch { /* cai no env */ } }
  return process.env.STRIPE_SECRET_KEY ?? null;
}

export async function webhookSecret(): Promise<string | null> {
  const saved = await getSetting<{ webhook?: string } | null>("stripe", null);
  if (saved?.webhook) { try { return await openAtRest(saved.webhook, "settings"); } catch { /* cai no env */ } }
  return process.env.STRIPE_WEBHOOK_SECRET ?? null;
}

export async function stripe<T = Record<string, unknown>>(path: string, init?: { method?: string; form?: Record<string, string> }): Promise<T> {
  const key = await stripeKey();
  if (!key) throw new Error("Stripe não configurado");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init?.method ?? (init?.form ? "POST" : "GET"),
    headers: { Authorization: `Bearer ${key}`, ...(init?.form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: init?.form ? new URLSearchParams(init.form).toString() : undefined,
    cache: "no-store",
  });
  const data = await res.json() as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`stripe ${path}: ${data.error?.message ?? res.status}`);
  return data;
}

export type StripeSession = { id: string; url: string | null; status: string; payment_status: string; amount_total: number; metadata?: Record<string, string> };

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Verifica a assinatura do webhook (Stripe-Signature: t=...,v1=...). */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceS = 300) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceS) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  const sigs = header.split(",").filter((kv) => kv.startsWith("v1=")).map((kv) => kv.slice(3));
  return sigs.some((s) => s.length === expected.length && timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
