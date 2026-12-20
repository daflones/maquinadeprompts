"use client";
import { useState } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { MQ64 } from "@/lib/mq/core";
import { copyText } from "../ui/toast";
import { Field } from "./ui";

const OPS: [string, string, string][] = [
  ["encode", "Escrever no alfabeto MQ64", "Só a camada do alfabeto (não é segredo, é a ‘letra’ da Máquina)."],
  ["decode", "Ler do alfabeto MQ64", "Desfaz o rotor e confere o símbolo de verificação."],
  ["seal", "Cifrar (AES-256-GCM + MQ64)", "Gera um texto mq1. com a chave mestra, propósito lab."],
  ["open", "Descriptografar um mq1.", "Abre um texto guardado. Chaves de usuários voltam mascaradas."],
];

export function CryptoLab() {
  const [op, setOp] = useState("encode");
  const [purpose, setPurpose] = useState("lab");
  const [text, setText] = useState("Olá, Máquina!");
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true); setErr(""); setOut("");
    try {
      const r = await secureFetch<{ out?: string; error?: string; masked?: boolean }>("/api/admin/crypto", { op, text, purpose });
      if (!r.ok || r.data.error) setErr(r.data.error ?? "Falhou."); else setOut((r.data.out ?? "") + (r.data.masked ? "   (mascarado)" : ""));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="flex flex-col gap-5">
    <section className="card card-pad flex flex-col gap-4">
      <h2 style={{ margin: 0, fontSize: 16 }}>Laboratório</h2>
      <div className="grid gap-2 sm:grid-cols-2">{OPS.map(([k, l, d]) => <button key={k} onClick={() => { setOp(k); setOut(""); setErr(""); }} className="card" style={{ textAlign: "left", padding: "12px 14px", borderRadius: 14, cursor: "pointer", borderColor: op === k ? "color-mix(in srgb, var(--accent) 60%, transparent)" : undefined }}>
        <strong style={{ fontSize: 13.5 }}>{l}</strong><br /><small className="muted" style={{ fontSize: 12 }}>{d}</small></button>)}</div>
      {op === "open" && <Field label="Propósito (a chave derivada muda com ele)"><select className="select" value={purpose} onChange={(e) => setPurpose(e.target.value)} style={{ maxWidth: 320 }}>
        <option value="lab">lab (textos do laboratório)</option><option value="eleven">eleven (chaves ElevenLabs)</option><option value="settings">settings (Stripe no painel)</option></select></Field>}
      <Field label="Entrada"><textarea className="textarea" style={{ fontFamily: "var(--font-mono)", fontSize: 13, minHeight: 90 }} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} disabled={busy || !text} onClick={run}>{busy ? <Loader2 size={14} className="spin" /> : <ArrowDown size={14} />}Executar</button>
      {err && <p style={{ color: "#ffb3bf", margin: 0, fontSize: 13 }}>{err}</p>}
      {out && <div><span className="label">Saída</span><pre className="code-block" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", maxHeight: 220 }}>{out}</pre><button className="btn btn-ghost btn-xs" style={{ marginTop: 8 }} onClick={() => copyText(out.replace(/ {3}\(mascarado\)$/, ""))}>Copiar</button></div>}
      <small className="muted" style={{ fontSize: 12 }}>Este próprio laboratório conversa com o servidor por envelope CMQ-1: abra a aba Rede do navegador e veja que o corpo enviado é só um texto mq1e.…</small>
    </section>
    <section className="card card-pad">
      <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>O alfabeto MQ64</h2>
      <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(16, minmax(0,1fr))" }}>{[...MQ64].map((c, i) => <div key={i} style={{ textAlign: "center", padding: "6px 0", border: "1px solid var(--border)", borderRadius: 8, fontFamily: "var(--font-mono)", fontSize: 13, background: i < 13 ? "color-mix(in srgb, var(--accent) 10%, transparent)" : undefined }}>{c}<br /><small className="muted" style={{ fontSize: 9.5 }}>{i}</small></div>)}</div>
    </section>
  </div>;
}
