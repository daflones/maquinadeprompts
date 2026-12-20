"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { ElevenTutorial } from "../ElevenTutorial";
import { toast } from "../ui/toast";

export function ElevenKeyCard({ hint }: { hint: string | null }) {
  const router = useRouter();
  const [key, setKey] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [h, setH] = useState(hint);
  const [quota, setQuota] = useState<string | null>(null);
  async function save() {
    setBusy(true); setErr("");
    try {
      const r = await secureFetch<{ ok?: boolean; hint?: string; error?: string; tier?: string; used?: number; limit?: number }>("/api/eleven/key", { key });
      setBusy(false);
      if (!r.ok || !r.data.ok) { setErr(r.data.error ?? "Não deu certo."); return; }
      setH(r.data.hint ?? null); setKey(""); toast("Chave conectada!");
      if (r.data.limit) setQuota(`Plano ${r.data.tier ?? ""}: ${r.data.used?.toLocaleString("pt-BR")} de ${r.data.limit.toLocaleString("pt-BR")} caracteres usados neste mês.`);
      router.refresh();
    } catch { setBusy(false); setErr("Falha de conexão."); }
  }
  async function remove() { if (!confirm("Remover sua chave do ElevenLabs?")) return; await fetch("/api/eleven/key", { method: "DELETE" }); setH(null); router.refresh(); }
  return <section className="card card-pad flex flex-col gap-4" style={{ borderColor: "color-mix(in srgb, #22d3ee 30%, var(--border))" }}>
    <div className="flex items-center gap-3"><span className="plan-icon" style={{ ["--plan-accent" as string]: "#22d3ee" }}><KeyRound size={20} /></span>
      <div><h2 style={{ fontSize: 18, margin: 0 }}>Chave do ElevenLabs</h2><p className="muted" style={{ margin: "3px 0 0", fontSize: 13 }}>Necessária para escolher vozes, ouvir prévias e gerar narrações.</p></div></div>
    {h ? <div className="flex flex-wrap items-center gap-3"><span className="chip chip-ok"><CheckCircle2 size={13} /> Conectada · <span className="mono">{h}</span></span><button className="btn btn-danger btn-sm" onClick={remove}><Trash2 size={14} /> Remover</button></div>
      : <div className="flex flex-col gap-3">
        <div className="flex gap-2 flex-wrap"><input className="input mono" style={{ flex: "1 1 280px" }} type="password" autoComplete="off" placeholder="sk_..." value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="btn btn-primary" disabled={busy || key.length < 20} onClick={save}>{busy && <Loader2 size={15} className="spin" />}Conectar</button></div>
        <div><ElevenTutorial /></div>
      </div>}
    {quota && <p className="hint">{quota}</p>}
    {err && <p className="alert alert-error">{err}</p>}
    <p className="hint flex items-center gap-1.5"><ShieldCheck size={13} /> A chave é cifrada no seu navegador (CMQ-1) e guardada criptografada (AES-256-GCM). Ninguém mais vê.</p>
  </section>;
}
