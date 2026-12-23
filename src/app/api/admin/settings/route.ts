import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { db, audit, setSetting } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { maskKey, readEnvelope, sealAtRest } from "@/lib/mq/server";
import { DEFAULT_ROUTING, GATEWAYS_FOR, isConfigured } from "@/lib/gateways";
import { mercadopago } from "@/lib/mercadopago";
import { mercosulpay } from "@/lib/mercosulpay";

const Site = z.object({
  announcement: z.string().trim().max(140), heroTitle: z.string().trim().min(2).max(80), heroAccent: z.string().trim().max(60),
  heroSub: z.string().trim().max(400), supportEmail: z.string().trim().max(120), whatsapp: z.string().trim().max(40),
});

const Routing = z.object({ pix: z.enum(["mercosulpay", "mercadopago", "stripe"]), card: z.enum(["mercadopago", "stripe"]) });

type Secrets = { secret?: string | null; webhook?: string | null };
/** O que cada gateway aceita como chave e como conferir, na hora de salvar, que ela funciona. */
const GATEWAY: Record<string, { secret: RegExp; secretError: string; webhook: RegExp; webhookError: string; test?: (token: string) => Promise<string> }> = {
  stripe: {
    secret: /^(sk|rk)_(live|test)_[A-Za-z0-9]{20,}$/, secretError: "Essa não parece uma chave secreta da Stripe (sk_live_… ou rk_live_…).",
    webhook: /^whsec_[A-Za-z0-9]{10,}$/, webhookError: "O segredo do webhook começa com whsec_.",
    test: async (token) => {
      const r = await fetch("https://api.stripe.com/v1/account", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
      if (r.status === 403) return "Chave restrita da Stripe salva. Ela precisa de escrita em Checkout Sessions e leitura em PaymentIntents.";
      if (!r.ok) throw new Error(`stripe account: ${r.status} `);
      const acc = await r.json() as { charges_enabled?: boolean; capabilities?: Record<string, string>; settings?: { dashboard?: { display_name?: string | null } } };
      const name = acc.settings?.dashboard?.display_name || "sem nome";
      if (!acc.charges_enabled) return `Chave da conta "${name}" salva, mas a Stripe ainda não liberou cobranças nela.`;
      return `Stripe conectada: conta "${name}"${acc.capabilities?.pix_payments === "active" ? ", com PIX ativo" : ". Confira se o PIX está ativo nela"}.`;
    },
  },
  mercadopago: {
    secret: /^APP_USR-[A-Za-z0-9-]{20,}$/, secretError: "Use o Access Token de produção do Mercado Pago (começa com APP_USR-). A Public Key não serve.",
    webhook: /^\S{16,200}$/, webhookError: "Confira a assinatura secreta do webhook.",
    test: async (token) => {
      await mercadopago("/users/me", { token });
      const methods = await mercadopago<{ id: string; status: string }[]>("/v1/payment_methods", { token });
      return methods.some((m) => m.id === "pix" && m.status === "active") ? "Mercado Pago conectado, com PIX e cartão." : "Mercado Pago conectado. O PIX não apareceu ativo nessa conta: cadastre uma chave PIX nela.";
    },
  },
  mercosulpay: {
    secret: /^otp_live_[A-Za-z0-9_-]{16,}$/, secretError: "Use uma chave de produção da MercosulPay (começa com otp_live_).",
    webhook: /^\S{16,200}$/, webhookError: "Confira o segredo do webhook.",
    test: async (token) => { await mercosulpay("/balance", { token }); return "MercosulPay conectada."; },
  },
};

/** Textos do site (JSON puro) ou segredos (envelope CMQ-1 obrigatório). */
export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { body, reply } = await readEnvelope<{ key: string; value: unknown }>(req, false);
  if (body.key === "site") {
    const p = Site.safeParse(body.value);
    if (!p.success) return reply({ error: "Confira os textos." }, 400);
    await setSetting("site", p.data);
    await audit(a.id, "admin.settings.site");
    return reply({ ok: true });
  }
  if (body.key === "payments") {
    const p = Routing.safeParse(body.value ?? DEFAULT_ROUTING);
    if (!p.success || !GATEWAYS_FOR.pix.includes(p.data.pix) || !GATEWAYS_FOR.card.includes(p.data.card)) return reply({ error: "Gateway inválido." }, 400);
    for (const g of [p.data.pix, p.data.card]) if (!(await isConfigured(g))) return reply({ error: "Salve a chave desse gateway antes de escolher." }, 400);
    await setSetting("payments", p.data);
    await audit(a.id, "admin.settings.payments", undefined, p.data);
    return reply({ ok: true });
  }
  const gateway = Object.hasOwn(GATEWAY, body.key) ? GATEWAY[body.key] : null;
  if (gateway) {
    if (!req.headers.get("x-mq")) return fail("Segredos só chegam cifrados.");
    const v = (body.value ?? {}) as Secrets;
    const cur = (await db().from("mp_settings").select("value").eq("key", body.key).maybeSingle()).data?.value as Record<string, string> | undefined ?? {};
    const next: Record<string, string> = { ...cur };
    let message = "Salvo e cifrado (CMQ-1).";
    for (const field of ["secret", "webhook"] as const) {
      const value = v[field];
      if (value === null) { delete next[field]; delete next[`${field}_hint`]; continue; }
      if (!value) continue;
      const key = value.trim();
      if (!gateway[field].test(key)) return reply({ error: gateway[`${field}Error`] }, 400);
      if (field === "secret" && gateway.test) {
        try { message = await gateway.test(key); }
        catch (e) {
          console.error("[settings] teste de chave", e);
          if (/: 40[13] /.test((e as Error).message)) return reply({ error: "O gateway recusou essa chave. Confira se copiou inteira." }, 400);
          message = "Salvo, mas o gateway não respondeu ao teste. Faça uma compra pequena para conferir.";
        }
      }
      next[field] = await sealAtRest(key, "settings"); next[`${field}_hint`] = maskKey(key);
    }
    await setSetting(body.key, next);
    await audit(a.id, `admin.settings.${body.key}`);
    return reply({ ok: true, message });
  }
  return reply({ error: "Chave de configuração desconhecida." }, 400);
});
