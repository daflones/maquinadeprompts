"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { toast } from "../ui/toast";

export function AccountForm({ name, email, hasPassword, google }: { name: string; email: string; hasPassword: boolean; google: boolean }) {
  const [n, setN] = useState(name); const [cur, setCur] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [hasPw, setHasPw] = useState(hasPassword);
  async function save() {
    setBusy(true); setErr("");
    const r = await secureFetch<{ ok?: boolean; error?: string }>("/api/account", { name: n, ...(pw ? { current: cur, password: pw } : {}) });
    setBusy(false); if (!r.ok || !r.data.ok) { setErr(r.data.error ?? "Não deu certo."); return; }
    if (pw) setHasPw(true);
    setCur(""); setPw(""); toast("Dados salvos!");
  }
  return <section className="card card-pad flex flex-col gap-4">
    <h2 style={{ fontSize: 18, margin: 0 }}>Seus dados</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <div><label className="label">Nome</label><input className="input" value={n} onChange={(e) => setN(e.target.value)} /></div>
      <div><label className="label">E-mail</label><input className="input" value={email} disabled />{google && <p className="hint">Conectado com o Google.</p>}</div>
      {hasPw && <div><label className="label">Senha atual</label><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>}
      <div><label className="label">Nova senha</label><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder={hasPw ? "deixe vazio para manter" : "opcional: crie para entrar também por e-mail"} /></div>
    </div>
    {err && <p className="alert alert-error">{err}</p>}
    <div><button className="btn btn-primary btn-sm" onClick={save} disabled={busy}>{busy && <Loader2 size={14} className="spin" />}Salvar</button></div>
  </section>;
}
