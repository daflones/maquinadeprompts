import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { db, getSetting } from "@/lib/db";
import { googleClientId } from "@/lib/google";
import { appUrl } from "@/lib/stripe";
import { dateBR } from "@/lib/format";
import { getRouting, isConfigured } from "@/lib/gateways";
import { GatewayKeys, GatewayRouting } from "@/components/admin/KeysPanel";
import { ConfirmRevoke } from "@/components/admin/ConfirmRevoke";

export const metadata = { title: "Chaves de API" };

export default async function Page() {
  type Hints = { secret_hint?: string; webhook_hint?: string };
  const [stripe, mp, mc, routing, hasStripe, hasMp, hasMc] = await Promise.all([
    getSetting<Hints>("stripe", {}), getSetting<Hints>("mercadopago", {}), getSetting<Hints>("mercosulpay", {}),
    getRouting(), isConfigured("stripe"), isConfigured("mercadopago"), isConfigured("mercosulpay"),
  ]);
  const { data: keys } = await db().from("mp_users").select("id,email,name,eleven_key_hint,created_at").not("eleven_key_hint", "is", null).order("created_at", { ascending: false }).limit(300);
  const env: [string, boolean, string][] = [
    ["SUPABASE_URL", !!process.env.SUPABASE_URL, "Banco de dados"],
    ["SUPABASE_SERVICE_ROLE_KEY", !!process.env.SUPABASE_SERVICE_ROLE_KEY, "Acesso do servidor ao banco"],
    ["MQ_MASTER_KEY", (process.env.MQ_MASTER_KEY ?? "").length >= 32, "Chave mestra da CMQ-1 (nunca troque depois de usar)"],
    ["SESSION_SECRET", !!process.env.SESSION_SECRET, "Assina o login"],
    ["MERCADOPAGO_ACCESS_TOKEN", hasMp, "Cartão e PIX (servidor ou painel)"],
    ["MERCOSULPAY_API_KEY", hasMc, "PIX (servidor ou painel)"],
    ["STRIPE_SECRET_KEY", !!process.env.STRIPE_SECRET_KEY || !!stripe.secret_hint, "Pagamentos (servidor ou painel)"],
    ["STRIPE_WEBHOOK_SECRET", !!process.env.STRIPE_WEBHOOK_SECRET || !!stripe.webhook_hint, "Opcional: confirma PIX tardio"],
    ["NEXT_PUBLIC_APP_URL", !!process.env.NEXT_PUBLIC_APP_URL, appUrl()],
    ["GOOGLE_CLIENT_ID", !!(await googleClientId()), "Login com Google (servidor ou mp_settings.google)"],
    ["ADMIN_EMAILS", !!process.env.ADMIN_EMAILS, "Quem vira admin ao entrar"],
  ];
  return <div className="flex flex-col gap-6" style={{ maxWidth: 1000 }}>
    <header><h1 className="page-title">Chaves de API</h1><p className="page-sub">Nenhuma chave aparece inteira aqui. As do banco ficam cifradas com a CMQ-1 (AES-256-GCM + alfabeto MQ64).</p></header>
    <section className="card card-pad">
      <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>Configuração do servidor</h2>
      <div className="grid gap-2 md:grid-cols-2">{env.map(([k, ok, d]) => <div key={k} className="flex items-center gap-3" style={{ padding: "9px 12px", border: "1px solid var(--border)", borderRadius: 12 }}>
        {ok ? <CheckCircle2 size={16} style={{ color: "var(--ok)" }} /> : <XCircle size={16} style={{ color: "var(--danger)" }} />}
        <span style={{ minWidth: 0 }}><code style={{ fontSize: 12 }}>{k}</code><br /><small className="muted" style={{ fontSize: 11.5 }}>{d}</small></span></div>)}</div>
    </section>
    <GatewayRouting routing={routing} ready={{ stripe: hasStripe, mercadopago: hasMp, mercosulpay: hasMc }} />
    <GatewayKeys gateway="stripe" ready={hasStripe} secretHint={stripe.secret_hint ?? null} webhookHint={stripe.webhook_hint ?? null} webhookUrl={`${appUrl()}/api/stripe/webhook`} />
    <GatewayKeys gateway="mercosulpay" ready={hasMc} secretHint={mc.secret_hint ?? null} webhookHint={mc.webhook_hint ?? null} webhookUrl={`${appUrl()}/api/mercosulpay/webhook`} />
    <GatewayKeys gateway="mercadopago" ready={hasMp} secretHint={mp.secret_hint ?? null} webhookHint={mp.webhook_hint ?? null} webhookUrl={`${appUrl()}/api/mercadopago/webhook`} />
    <section className="flex flex-col gap-3">
      <h2 style={{ margin: 0, fontSize: 16 }}>Chaves ElevenLabs dos usuários <span className="muted" style={{ fontWeight: 400 }}>· {keys?.length ?? 0}</span></h2>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>Cada pessoa usa a própria chave para gerar narração. Você pode revogar uma chave (ex.: abuso); a pessoa precisará conectar de novo.</p>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Conta</th><th>Chave</th><th>Conta criada</th><th></th></tr></thead>
        <tbody>{(keys ?? []).map((k) => <tr key={k.id}><td><span style={{ color: "var(--white)" }}>{k.name || "—"}</span><br /><span className="muted" style={{ fontSize: 12 }}>{k.email}</span></td><td><code>{k.eleven_key_hint}</code></td><td>{dateBR(k.created_at)}</td><td style={{ textAlign: "right" }}><ConfirmRevoke id={k.id} /></td></tr>)}
        {!keys?.length && <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>Ninguém conectou uma chave ainda.</td></tr>}</tbody>
      </table></div>
      <Link href="/admin/cripto" className="muted" style={{ fontSize: 13 }}>Como a criptografia funciona →</Link>
    </section>
  </div>;
}
