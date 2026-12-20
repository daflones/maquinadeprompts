"use client";
import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { ConfirmBtn, Field, Switch, useAdmin } from "./ui";
import { DEMOS, VideoDemo, type DemoKind } from "../demos/VideoDemo";

type S = { id?: string; title: string; style: string; demo: string | null; video_url: string | null; poster_url: string | null; prompt_slug: string | null; sort: number; active: boolean };

function Item({ s, onDone }: { s: S; onDone?: () => void }) {
  const { call } = useAdmin();
  const [f, setF] = useState(s);
  const set = <K extends keyof S>(k: K, v: S[K]) => setF((x) => ({ ...x, [k]: v }));
  async function save() {
    const body = { ...f, video_url: f.video_url?.trim() || null, poster_url: f.poster_url?.trim() || null, prompt_slug: f.prompt_slug?.trim() || null, demo: f.demo || null, sort: Number(f.sort) };
    delete (body as { id?: string }).id;
    const ok = s.id ? await call("PATCH", `/api/admin/showcase/${s.id}`, body, "Exemplo salvo") : await call("POST", "/api/admin/showcase", body, "Exemplo adicionado");
    if (ok) onDone?.();
  }
  return <div className="card card-pad grid gap-4 md:grid-cols-[150px_1fr]" style={{ opacity: f.active ? 1 : 0.65 }}>
    <VideoDemo kind={(f.demo as DemoKind) || null} videoUrl={f.video_url || null} poster={f.poster_url || null} style={{ width: 150 }} />
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Título"><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Estilo (subtítulo)"><input className="input" value={f.style} onChange={(e) => set("style", e.target.value)} /></Field>
        <Field label="Animação em código"><select className="select" value={f.demo ?? ""} onChange={(e) => set("demo", e.target.value || null)}><option value="">Nenhuma (usar vídeo)</option>{DEMOS.map((d) => <option key={d.kind} value={d.kind}>{d.title}</option>)}</select></Field>
        <Field label="Link do vídeo .mp4" hint="Se preencher, o vídeo toma o lugar da animação."><input className="input" placeholder="https://…/video.mp4" value={f.video_url ?? ""} onChange={(e) => set("video_url", e.target.value)} /></Field>
        <Field label="Capa (imagem)"><input className="input" placeholder="https://…/capa.jpg" value={f.poster_url ?? ""} onChange={(e) => set("poster_url", e.target.value)} /></Field>
        <Field label="Slug do prompt (opcional)" hint="Liga o exemplo ao estilo do acervo."><input className="input" placeholder="001-trailer-epico" value={f.prompt_slug ?? ""} onChange={(e) => set("prompt_slug", e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Field label="Ordem"><input className="input" type="number" style={{ width: 90 }} value={f.sort} onChange={(e) => set("sort", Number(e.target.value))} /></Field>
        <label className="flex items-center gap-2" style={{ fontSize: 13, marginTop: 22 }}><Switch on={f.active} onChange={(v) => set("active", v)} label="Ativo" />Aparece na landing</label>
        <div className="flex gap-2" style={{ marginTop: 22, marginLeft: "auto" }}>
          <button className="btn btn-primary btn-sm" onClick={save}><Save size={14} />{s.id ? "Salvar" : "Adicionar"}</button>
          {s.id ? <ConfirmBtn className="btn btn-ghost btn-sm" onConfirm={() => call("DELETE", `/api/admin/showcase/${s.id}`, undefined, "Removido")}><Trash2 size={14} />Remover</ConfirmBtn> : <button className="btn btn-ghost btn-sm" onClick={onDone}>Cancelar</button>}
        </div>
      </div>
    </div>
  </div>;
}

export function ShowcaseEditor({ items }: { items: S[] }) {
  const [adding, setAdding] = useState(false);
  return <div className="flex flex-col gap-4">
    {items.map((s) => <Item key={s.id} s={s} />)}
    {adding ? <Item s={{ title: "", style: "", demo: "kinetic", video_url: null, poster_url: null, prompt_slug: null, sort: items.length + 1, active: true }} onDone={() => setAdding(false)} />
      : <button className="btn btn-glass" style={{ alignSelf: "flex-start" }} onClick={() => setAdding(true)}><Plus size={15} />Adicionar exemplo</button>}
  </div>;
}
