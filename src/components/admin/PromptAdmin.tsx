"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookPlus, Eye, EyeOff, Loader2, Pencil, Save, Star, Trash2 } from "lucide-react";
import { ConfirmBtn, Field, Switch, useAdmin } from "./ui";
import { toast } from "../ui/toast";
import { DEMOS } from "../demos/VideoDemo";

type Row = { id: string; slug: string; status: string; featured: boolean; is_library: boolean; available?: boolean };

export function PromptRowActions({ p, community }: { p: Row; community?: boolean }) {
  const { call } = useAdmin();
  const url = `/api/admin/prompts/${p.id}`;
  return <div className="flex flex-wrap justify-end gap-1.5">
    <button className="icon-btn" title={p.featured ? "Tirar destaque" : "Destacar"} onClick={() => call("PATCH", url, { featured: !p.featured }, p.featured ? "Destaque removido" : "Destacado")} style={p.featured ? { color: "var(--accent2)" } : undefined}><Star size={15} fill={p.featured ? "currentColor" : "none"} /></button>
    <button className="icon-btn" title={p.status === "active" ? "Ocultar" : "Mostrar"} onClick={() => call("PATCH", url, { status: p.status === "active" ? "hidden" : "active" }, p.status === "active" ? "Ocultado" : "Visível de novo")}>{p.status === "active" ? <Eye size={15} /> : <EyeOff size={15} />}</button>
    <Link className="icon-btn" title="Editar" href={`/admin/acervo/${p.id}`}><Pencil size={15} /></Link>
    {community && !p.is_library && <ConfirmBtn className="btn btn-glass btn-xs" ask="Levar ao acervo?" onConfirm={() => call("PATCH", url, { is_library: true, visibility: "private" }, "Agora faz parte do acervo")}><BookPlus size={13} />Acervo</ConfirmBtn>}
    {community && p.status !== "removed" && <ConfirmBtn onConfirm={() => call("PATCH", url, { status: "removed" }, "Removido da comunidade")}>Remover</ConfirmBtn>}
    <ConfirmBtn className="icon-btn" ask="Apagar?" onConfirm={() => call("DELETE", url, undefined, "Apagado")}><Trash2 size={15} /></ConfirmBtn>
  </div>;
}

export function CommentActions({ id, hidden }: { id: string; hidden: boolean }) {
  const { call } = useAdmin();
  return <div className="flex gap-1.5">
    <button className="btn btn-ghost btn-xs" onClick={() => call("PATCH", `/api/admin/comments/${id}`, { hidden: !hidden }, hidden ? "Comentário visível" : "Comentário oculto")}>{hidden ? "Mostrar" : "Ocultar"}</button>
    <ConfirmBtn onConfirm={() => call("DELETE", `/api/admin/comments/${id}`, undefined, "Comentário apagado")}>Apagar</ConfirmBtn>
  </div>;
}

type Full = { id?: string; slug?: string; number?: number | null; title: string; category: string; tags: string[]; summary: string; body: string; palette: string[]; demo: string | null; duration_s: number | null; is_library: boolean; visibility: string; available: boolean; status: string; featured: boolean };

export function AdminPromptForm({ init, categories }: { init: Full; categories: string[] }) {
  const router = useRouter();
  const [f, setF] = useState({ ...init, tagsText: init.tags.join(", ") });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const jsonState = (() => { try { const j = JSON.parse(f.body); return Array.isArray(j?.narracao?.falas) ? `JSON válido · ${j.narracao.falas.length} falas de narração` : "JSON válido · sem narracao.falas (o estúdio de voz não vai achar falas)"; } catch (e) { return f.body.trim().startsWith("{") ? `JSON com erro: ${(e as Error).message}` : "Texto livre (não é JSON)"; } })();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  async function save() {
    setBusy(true); setErr("");
    const { tagsText, id: _id, ...rest } = f; void _id;
    const body = { ...rest, tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean), duration_s: f.duration_s ? Number(f.duration_s) : null, number: f.number ? Number(f.number) : null, demo: f.demo || null };
    const r = await fetch(init.id ? `/api/admin/prompts/${init.id}` : "/api/admin/prompts", { method: init.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { setErr(d.error ?? "Não deu certo."); return; }
    toast("Salvo!"); router.push(f.is_library ? "/admin/acervo" : "/admin/comunidade"); router.refresh();
  }
  function format() { try { set("body", JSON.stringify(JSON.parse(f.body), null, 2)); } catch { toast("O JSON tem erro, não deu para formatar."); } }
  return <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="Título"><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Número"><input className="input" type="number" value={f.number ?? ""} onChange={(e) => set("number", e.target.value ? Number(e.target.value) : null)} /></Field>
      </div>
      <Field label="Resumo (aparece no card)"><textarea className="textarea" style={{ minHeight: 70 }} value={f.summary} onChange={(e) => set("summary", e.target.value)} /></Field>
      <div>
        <div className="flex items-center justify-between" style={{ marginBottom: 7 }}><span className="label" style={{ margin: 0 }}>JSON do vídeo</span><button className="btn btn-ghost btn-xs" onClick={format}>Formatar</button></div>
        <textarea className="textarea code-block" spellCheck={false} style={{ minHeight: 520, whiteSpace: "pre", maxHeight: "none" }} value={f.body} onChange={(e) => set("body", e.target.value)} />
        <small className={jsonState.startsWith("JSON com erro") ? "" : "muted"} style={{ fontSize: 12, color: jsonState.startsWith("JSON com erro") ? "#ffb3bf" : undefined }}>{jsonState}</small>
      </div>
    </div>
    <aside className="card card-pad flex flex-col gap-4" style={{ alignSelf: "start", position: "sticky", top: 20 }}>
      <Field label="Categoria"><input className="input" list="cats" value={f.category} onChange={(e) => set("category", e.target.value)} /><datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></Field>
      <Field label="Tags (separadas por vírgula)"><input className="input" value={f.tagsText} onChange={(e) => set("tagsText", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Duração (s)"><input className="input" type="number" value={f.duration_s ?? ""} onChange={(e) => set("duration_s", e.target.value ? Number(e.target.value) : null)} /></Field>
        <Field label="Animação da capa"><select className="select" value={f.demo ?? ""} onChange={(e) => set("demo", e.target.value || null)}><option value="">Capa padrão</option>{DEMOS.map((d) => <option key={d.kind} value={d.kind}>{d.title}</option>)}</select></Field>
      </div>
      <Field label="Paleta"><div className="flex gap-2">{[0, 1, 2, 3].map((i) => <input key={i} type="color" value={f.palette[i] ?? "#101016"} onChange={(e) => { const p = [...f.palette]; while (p.length <= i) p.push("#101016"); p[i] = e.target.value; set("palette", p); }} style={{ width: 44, height: 36, border: "1px solid var(--border)", borderRadius: 10, background: "transparent" }} />)}</div></Field>
      <Field label="Status"><select className="select" value={f.status} onChange={(e) => set("status", e.target.value)}><option value="active">Ativo</option><option value="hidden">Oculto</option><option value="removed">Removido</option></select></Field>
      {([["is_library", "Faz parte do acervo (liberado para quem tem acesso total)"], ["featured", "Destaque"], ["available", "Disponível para pegar (comunidade)"]] as [keyof Full, string][]).map(([k, l]) => <label key={k} className="flex items-center gap-3" style={{ fontSize: 13 }}><Switch on={!!f[k]} onChange={(v) => set(k as "featured", v)} label={l} />{l}</label>)}
      {!f.is_library && <Field label="Visibilidade"><select className="select" value={f.visibility} onChange={(e) => set("visibility", e.target.value)}><option value="community">Comunidade</option><option value="private">Privado</option></select></Field>}
      {err && <p style={{ color: "#ffb3bf", fontSize: 13, margin: 0 }}>{err}</p>}
      <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? <Loader2 size={15} className="spin" /> : <Save size={15} />}{init.id ? "Salvar alterações" : "Adicionar"}</button>
      {init.slug && <Link href={`/app/prompt/${init.slug}`} className="btn btn-ghost btn-sm">Ver como usuário</Link>}
    </aside>
  </div>;
}
