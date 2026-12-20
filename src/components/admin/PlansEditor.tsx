"use client";
import { useState } from "react";
import { GripVertical, Plus, Save, Trash2 } from "lucide-react";
import { ConfirmBtn, Field, Switch, useAdmin } from "./ui";

type Plan = { id?: string; slug: string; name: string; price_cents: number; prompts: number; badge: string | null; description: string; features: string[]; featured: boolean; active: boolean; sort: number };

function PlanForm({ plan, onDone }: { plan: Plan; onDone?: () => void }) {
  const { call } = useAdmin();
  const [p, setP] = useState({ ...plan, price: (plan.price_cents / 100).toFixed(2).replace(".", ","), feats: plan.features.join("\n") });
  const per = p.prompts > 0 ? (Number(p.price.replace(",", ".")) / p.prompts) : 0;
  async function save() {
    const body = { slug: p.slug, name: p.name, price_cents: Math.round(Number(p.price.replace(/\./g, "").replace(",", ".")) * 100), prompts: Number(p.prompts), badge: p.badge?.trim() || null, description: p.description, features: p.feats.split("\n").map((x) => x.trim()).filter(Boolean), featured: p.featured, active: p.active, sort: Number(p.sort) };
    const ok = plan.id ? await call("PATCH", `/api/admin/plans/${plan.id}`, body, "Plano salvo") : await call("POST", "/api/admin/plans", body, "Plano criado");
    if (ok) onDone?.();
  }
  return <div className="card card-pad flex flex-col gap-4" style={{ opacity: p.active ? 1 : 0.7 }}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><GripVertical size={15} className="muted" /><strong style={{ fontSize: 17 }}>{p.name || "Novo plano"}</strong>{p.featured && <span className="chip chip-accent" style={{ fontSize: 11 }}>destaque</span>}{!p.active && <span className="chip" style={{ fontSize: 11 }}>oculto</span>}</div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2" style={{ fontSize: 13 }}><Switch on={p.active} onChange={(v) => setP({ ...p, active: v })} label="Ativo" />Ativo</label>
        <label className="flex items-center gap-2" style={{ fontSize: 13 }}><Switch on={p.featured} onChange={(v) => setP({ ...p, featured: v })} label="Destaque" />Destaque</label>
      </div>
    </div>
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}>
      <Field label="Nome"><input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
      <Field label="Identificador" hint="Usado no link ?plano="><input className="input" value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} /></Field>
      <Field label="Preço (R$)" hint={per ? `R$ ${per.toFixed(2).replace(".", ",")} por prompt` : undefined}><input className="input" inputMode="decimal" value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} /></Field>
      <Field label="Prompts (créditos)"><input className="input" type="number" value={p.prompts} onChange={(e) => setP({ ...p, prompts: Number(e.target.value) })} /></Field>
      <Field label="Selo" hint="Ex.: Mais escolhido"><input className="input" value={p.badge ?? ""} onChange={(e) => setP({ ...p, badge: e.target.value })} /></Field>
      <Field label="Ordem"><input className="input" type="number" value={p.sort} onChange={(e) => setP({ ...p, sort: Number(e.target.value) })} /></Field>
    </div>
    <Field label="Descrição curta"><input className="input" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
    <Field label="Itens do card (um por linha)"><textarea className="textarea" style={{ minHeight: 110 }} value={p.feats} onChange={(e) => setP({ ...p, feats: e.target.value })} /></Field>
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-primary btn-sm" onClick={save}><Save size={14} />{plan.id ? "Salvar" : "Criar plano"}</button>
      {plan.id && <ConfirmBtn className="btn btn-ghost btn-sm" ask="Apagar o plano?" onConfirm={() => call("DELETE", `/api/admin/plans/${plan.id}`, undefined, "Plano apagado")}><Trash2 size={14} />Apagar</ConfirmBtn>}
      {onDone && <button className="btn btn-ghost btn-sm" onClick={onDone}>Cancelar</button>}
    </div>
  </div>;
}

export function PlansEditor({ plans }: { plans: Plan[] }) {
  const [adding, setAdding] = useState(false);
  return <div className="flex flex-col gap-4">
    {plans.map((p) => <PlanForm key={p.id + String(p.sort) + p.price_cents} plan={p} />)}
    {adding ? <PlanForm plan={{ slug: "", name: "", price_cents: 4900, prompts: 300, badge: null, description: "", features: [], featured: false, active: true, sort: plans.length + 1 }} onDone={() => setAdding(false)} />
      : <button className="btn btn-glass" onClick={() => setAdding(true)} style={{ alignSelf: "flex-start" }}><Plus size={15} />Novo plano</button>}
  </div>;
}
