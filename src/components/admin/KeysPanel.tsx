"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Copy, Loader2, LockKeyhole, Route, Save } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { toast } from "../ui/toast";
import { Field } from "./ui";

type Gateway = "mercadopago" | "mercosulpay" | "stripe";
const INFO: Record<Gateway, { name: string; about: string; secret: string; secretPh: string; webhook: string; webhookPh: string; steps: string }> = {
  mercosulpay: {
    name: "MercosulPay", about: "Gera o PIX com QR Code dentro do site.",
    secret: "Chave de API", secretPh: "otp_live_…", webhook: "Segredo do webhook", webhookPh: "Segredo mostrado ao criar o webhook",
    steps: "Na MercosulPay, abra Integração. Crie uma chave e um webhook com o endereço abaixo, com os eventos pix.received, pix.refunded e pix.med.closed. A chave e o segredo aparecem uma única vez.",
  },
  mercadopago: {
    name: "Mercado Pago", about: "Cobra no cartão e também pode gerar o PIX.",
    secret: "Access Token de produção", secretPh: "APP_USR-…", webhook: "Assinatura secreta do webhook", webhookPh: "Assinatura secreta",
    steps: "Em Suas integrações, abra a aplicação. O Access Token fica em Credenciais de produção. Em Webhooks, use o endereço abaixo com o evento Pagamentos e copie a assinatura secreta.",
  },
  stripe: {
    name: "Stripe", about: "Cobra PIX e cartão. Salve aqui a chave da conta Stripe da Máquina de Prompts: sem ela, o site usa a chave do servidor, que é a da conta do SeekerAI.",
    secret: "Chave secreta", secretPh: "sk_live_…", webhook: "Segredo do webhook", webhookPh: "whsec_…",
    steps: "No webhook, use o endereço abaixo com os eventos checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired, charge.refunded e charge.dispute.created.",
  },
};

export function GatewayRouting({ routing, ready }: { routing: { pix: Gateway; card: Gateway }; ready: Record<Gateway, boolean> }) {
  const router = useRouter();
  const [value, setValue] = useState(routing);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const r = await secureFetch<{ error?: string }>("/api/admin/settings", { key: "payments", value });
      toast(r.ok ? "Gateways atualizados." : r.data.error ?? "Não deu certo."); if (r.ok) router.refresh();
    } catch { toast("Sem conexão. Tente de novo."); } finally { setBusy(false); }
  }
  const pick = (method: "pix" | "card", options: Gateway[]) => <select className="input" value={value[method]} onChange={(e) => setValue({ ...value, [method]: e.target.value as Gateway })}>
    {options.map((g) => <option key={g} value={g}>{INFO[g].name}{ready[g] ? "" : " (falta a chave)"}</option>)}
  </select>;
  return <section className="card card-pad flex flex-col gap-4">
    <div className="flex items-center gap-2"><Route size={16} style={{ color: "var(--accent)" }} /><h2 style={{ margin: 0, fontSize: 16 }}>Quem processa os pagamentos</h2></div>
    <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>Se o gateway escolhido falhar na hora de cobrar, o site tenta sozinho o outro que tiver chave salva.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="PIX">{pick("pix", ["stripe", "mercadopago", "mercosulpay"])}</Field>
      <Field label="Cartão">{pick("card", ["stripe", "mercadopago"])}</Field>
    </div>
    <div><button className="btn btn-primary btn-sm" disabled={busy || (value.pix === routing.pix && value.card === routing.card)} onClick={() => void save()}>{busy ? <Loader2 size={14} className="spin" /> : <Save size={14} />}Salvar escolha</button></div>
  </section>;
}

export function GatewayKeys({ gateway, ready, secretHint, webhookHint, webhookUrl }: { gateway: Gateway; ready: boolean; secretHint: string | null; webhookHint: string | null; webhookUrl: string }) {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [webhook, setWebhook] = useState("");
  const [busy, setBusy] = useState(false);
  const info = INFO[gateway];
  async function send(value: { secret?: string | null; webhook?: string | null }) {
    setBusy(true);
    try {
      const r = await secureFetch<{ error?: string; message?: string }>("/api/admin/settings", { key: gateway, value });
      if (!r.ok) { toast(r.data.error ?? "Não deu certo."); return; }
      toast(r.data.message ?? "Salvo."); setSecret(""); setWebhook(""); router.refresh();
    } catch { toast("Sem conexão. Tente de novo."); } finally { setBusy(false); }
  }
  return <section className="card card-pad flex flex-col gap-4">
    <div className="flex items-center gap-2"><LockKeyhole size={16} style={{ color: "var(--accent)" }} /><h2 style={{ margin: 0, fontSize: 16 }}>{info.name}</h2>
      <span className={`chip ${ready ? "chip-ok" : ""}`}>{ready && <CheckCircle2 size={12} />}{ready ? "Com chave" : "Sem chave"}</span></div>
    <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>{info.about} {info.steps}</p>
    <div className="flex flex-wrap items-center gap-2"><code style={{ fontSize: 12, overflowWrap: "anywhere" }}>{webhookUrl}</code>
      <button type="button" className="btn btn-glass btn-xs" onClick={() => { navigator.clipboard.writeText(webhookUrl).then(() => toast("Endereço copiado."), () => toast("Não consegui copiar.")); }}><Copy size={12} />Copiar</button></div>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label={info.secret} hint={secretHint ? `Salva no painel: ${secretHint}` : ready ? "Usando a chave do servidor." : "Nenhuma chave salva."}><input className="input" type="password" autoComplete="off" placeholder={info.secretPh} value={secret} onChange={(e) => setSecret(e.target.value)} /></Field>
      <Field label={`${info.webhook} (opcional)`} hint={webhookHint ? `Salvo no painel: ${webhookHint}` : "Sem segredo salvo no painel."}><input className="input" type="password" autoComplete="off" placeholder={info.webhookPh} value={webhook} onChange={(e) => setWebhook(e.target.value)} /></Field>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-primary btn-sm" disabled={busy || (!secret && !webhook)} onClick={() => send({ ...(secret ? { secret } : {}), ...(webhook ? { webhook } : {}) })}>{busy ? <Loader2 size={14} className="spin" /> : <Save size={14} />}Testar e salvar cifrado</button>
      {secretHint && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send({ secret: null })}>Apagar chave</button>}
      {webhookHint && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send({ webhook: null })}>Apagar segredo do webhook</button>}
    </div>
  </section>;
}
