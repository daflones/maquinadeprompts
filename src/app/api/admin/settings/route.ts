import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { db, audit, setSetting } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { maskKey, readEnvelope, sealAtRest } from "@/lib/mq/server";

const Site = z.object({
  announcement: z.string().trim().max(140), heroTitle: z.string().trim().min(2).max(80), heroAccent: z.string().trim().max(60),
  heroSub: z.string().trim().max(400), supportEmail: z.string().trim().max(120), whatsapp: z.string().trim().max(40),
});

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
  if (body.key === "stripe") {
    if (!req.headers.get("x-mq")) return fail("Segredos só chegam cifrados.");
    const v = (body.value ?? {}) as { secret?: string | null; webhook?: string | null };
    const cur = (await db().from("mp_settings").select("value").eq("key", "stripe").maybeSingle()).data?.value as Record<string, string> | undefined ?? {};
    const next: Record<string, string> = { ...cur };
    if (v.secret === null) { delete next.secret; delete next.secret_hint; }
    else if (v.secret) {
      if (!/^(sk|rk)_(live|test)_[A-Za-z0-9]{20,}$/.test(v.secret.trim())) return reply({ error: "Essa não parece uma chave secreta da Stripe (sk_live_… ou rk_live_…)." }, 400);
      next.secret = await sealAtRest(v.secret.trim(), "settings"); next.secret_hint = maskKey(v.secret.trim());
    }
    if (v.webhook === null) { delete next.webhook; delete next.webhook_hint; }
    else if (v.webhook) {
      if (!/^whsec_[A-Za-z0-9]{10,}$/.test(v.webhook.trim())) return reply({ error: "O segredo do webhook começa com whsec_." }, 400);
      next.webhook = await sealAtRest(v.webhook.trim(), "settings"); next.webhook_hint = maskKey(v.webhook.trim());
    }
    await setSetting("stripe", next);
    await audit(a.id, "admin.settings.stripe");
    return reply({ ok: true, secret_hint: next.secret_hint ?? null, webhook_hint: next.webhook_hint ?? null });
  }
  return reply({ error: "Chave de configuração desconhecida." }, 400);
});
