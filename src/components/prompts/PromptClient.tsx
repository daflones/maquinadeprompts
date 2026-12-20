"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AudioLines, Copy, Download, Loader2, Pencil, Plus, Star, Trash2, Unlock } from "lucide-react";
import { copyText, toast } from "../ui/toast";
import { dateTimeBR, initials } from "@/lib/format";

export function JsonPanel({ id, slug, body }: { id: string; slug: string; body: string }) {
  const pretty = (() => { try { return JSON.stringify(JSON.parse(body), null, 2); } catch { return body; } })();
  return <div className="flex flex-col gap-3">
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-primary btn-sm" onClick={() => copyText(pretty, "JSON copiado! Cole no Claude.")}><Copy size={14} /> Copiar JSON</button>
      <a className="btn btn-glass btn-sm" href={`/api/prompts/${id}/download`}><Download size={14} /> Baixar .json</a>
      <Link className="btn btn-glass btn-sm" href={`/app/narracao?p=${slug}`}><AudioLines size={14} /> Gerar narração</Link>
    </div>
    <pre className="code-block">{pretty}</pre>
  </div>;
}

export function UnlockBox({ id, credits }: { id: string; credits: number }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  async function go() {
    if (credits <= 0) { router.push("/app/planos"); return; }
    setBusy(true);
    const r = await fetch("/api/prompts/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { toast(d.error ?? "Não deu certo."); return; }
    toast("Liberado!"); router.refresh();
  }
  return <button className="btn btn-primary" onClick={go} disabled={busy}>{busy ? <Loader2 size={16} className="spin" /> : <Unlock size={16} />}{credits > 0 ? `Liberar por 1 crédito (você tem ${credits})` : "Comprar créditos"}</button>;
}

export function GrabButton({ id, has }: { id: string; has: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [ok, setOk] = useState(has);
  if (ok) return <span className="chip chip-ok">Na sua coleção</span>;
  return <button className="btn btn-glass btn-sm" disabled={busy} onClick={async () => {
    setBusy(true); const r = await fetch("/api/prompts/grab", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const d = await r.json(); setBusy(false); if (!r.ok) { toast(d.error); return; } setOk(true); toast("Adicionado à sua coleção!"); router.refresh();
  }}>{busy ? <Loader2 size={14} className="spin" /> : <Plus size={14} />} Pegar para minha coleção</button>;
}

export function Rating({ id, avg, count, mine }: { id: string; avg: number; count: number; mine: number }) {
  const [v, setV] = useState(mine); const [a, setA] = useState({ avg, count }); const [hover, setHover] = useState(0);
  async function rate(s: number) {
    setV(s); const r = await fetch(`/api/prompts/${id}/rate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stars: s }) });
    const d = await r.json(); if (r.ok) { setA({ avg: Number(d.rating_avg), count: d.rating_count }); toast("Avaliação salva!"); }
  }
  return <div className="flex items-center gap-3 flex-wrap">
    <span className="stars" onMouseLeave={() => setHover(0)}>{[1, 2, 3, 4, 5].map((s) => <button key={s} aria-label={`${s} estrelas`} className={(hover || v) >= s ? "on" : ""} onMouseEnter={() => setHover(s)} onClick={() => rate(s)}><Star size={20} fill="currentColor" /></button>)}</span>
    <span className="muted" style={{ fontSize: 13 }}>{a.count ? `${a.avg.toFixed(1)} de 5 · ${a.count} avaliação${a.count > 1 ? "ões" : ""}` : "Seja o primeiro a avaliar"}</span>
  </div>;
}

type C = { id: string; body: string; created_at: string; user_id: string; user: { name: string; avatar_hue: number } | null };
export function Comments({ id, initial, me, admin }: { id: string; initial: C[]; me: string; admin: boolean }) {
  const [list, setList] = useState(initial); const [text, setText] = useState(""); const [busy, setBusy] = useState(false);
  async function send() {
    if (text.trim().length < 2) return; setBusy(true);
    const r = await fetch(`/api/prompts/${id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text }) });
    const d = await r.json(); setBusy(false); if (!r.ok) { toast(d.error); return; } setList([...list, d.comment]); setText("");
  }
  async function del(cid: string) { const r = await fetch(`/api/comments/${cid}`, { method: "DELETE" }); if (r.ok) setList(list.filter((c) => c.id !== cid)); }
  return <div className="flex flex-col gap-4">
    {list.length === 0 && <p className="muted" style={{ fontSize: 14, margin: 0 }}>Nenhum comentário ainda.</p>}
    {list.map((c) => <div key={c.id} className="flex gap-3">
      <span style={{ width: 32, height: 32, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, background: `hsl(${c.user?.avatar_hue ?? 200} 70% 45%)` }}>{initials(c.user?.name ?? "?")}</span>
      <div style={{ flex: 1 }}><div className="flex items-center gap-2" style={{ fontSize: 13 }}><strong>{c.user?.name ?? "Alguém"}</strong><span className="muted" style={{ fontSize: 12 }}>{dateTimeBR(c.created_at)}</span>
        {(c.user_id === me || admin) && <button className="icon-btn" style={{ width: 26, height: 26, marginLeft: "auto" }} onClick={() => del(c.id)} aria-label="Apagar"><Trash2 size={13} /></button>}</div>
        <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--fg2)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{c.body}</p></div>
    </div>)}
    <div className="flex gap-2 items-end"><textarea className="textarea" style={{ minHeight: 70 }} placeholder="Conte como ficou o seu vídeo, dê dicas…" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
      <button className="btn btn-primary btn-sm" disabled={busy} onClick={send}>{busy ? <Loader2 size={14} className="spin" /> : "Comentar"}</button></div>
  </div>;
}

export function OwnerActions({ id, slug }: { id: string; slug: string }) {
  const router = useRouter();
  return <div className="flex gap-2">
    <Link className="btn btn-glass btn-sm" href={`/app/criar?edit=${slug}`}><Pencil size={14} /> Editar</Link>
    <button className="btn btn-danger btn-sm" onClick={async () => { if (!confirm("Apagar este prompt? Não dá para desfazer.")) return; const r = await fetch(`/api/prompts/${id}`, { method: "DELETE" }); if (r.ok) { router.replace("/app/meus-prompts"); router.refresh(); } }}><Trash2 size={14} /> Apagar</button>
  </div>;
}
