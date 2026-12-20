"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LockKeyhole, Save } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { toast } from "../ui/toast";
import { Field } from "./ui";

export function StripeKeys({ secretHint, webhookHint }: { secretHint: string | null; webhookHint: string | null }) {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [webhook, setWebhook] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(value: { secret?: string | null; webhook?: string | null }) {
    setBusy(true);
    try {
      const r = await secureFetch<{ error?: string }>("/api/admin/settings", { key: "stripe", value });
      if (!r.ok) { toast(r.data.error ?? "Não deu certo."); return; }
      toast("Salvo e cifrado (CMQ-1)."); setSecret(""); setWebhook(""); router.refresh();
    } finally { setBusy(false); }
  }
  return <div className="card card-pad flex flex-col gap-4">
    <div className="flex items-center gap-2"><LockKeyhole size={16} style={{ color: "var(--accent)" }} /><h2 style={{ margin: 0, fontSize: 16 }}>Stripe</h2></div>
    <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>Por padrão o site usa a chave da Stripe configurada no servidor (a mesma conta do SeekerAI). Se quiser trocar sem mexer no EasyPanel, cole uma chave aqui: ela viaja cifrada pela CMQ-1 e fica guardada cifrada no banco.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Chave secreta" hint={secretHint ? `Em uso pelo painel: ${secretHint}` : "Usando a chave do servidor."}><input className="input" type="password" autoComplete="off" placeholder="sk_live_…" value={secret} onChange={(e) => setSecret(e.target.value)} /></Field>
      <Field label="Segredo do webhook (opcional)" hint={webhookHint ? `Em uso pelo painel: ${webhookHint}` : "Sem segredo salvo no painel."}><input className="input" type="password" autoComplete="off" placeholder="whsec_…" value={webhook} onChange={(e) => setWebhook(e.target.value)} /></Field>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-primary btn-sm" disabled={busy || (!secret && !webhook)} onClick={() => send({ ...(secret ? { secret } : {}), ...(webhook ? { webhook } : {}) })}>{busy ? <Loader2 size={14} className="spin" /> : <Save size={14} />}Salvar cifrado</button>
      {secretHint && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send({ secret: null })}>Voltar para a chave do servidor</button>}
      {webhookHint && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send({ webhook: null })}>Apagar segredo do webhook</button>}
    </div>
  </div>;
}
