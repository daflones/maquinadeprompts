"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { ConfirmBtn, Field, useAdmin } from "./ui";

export function OrderActions({ id, status, provider }: { id: string; status: string; provider: string }) {
  const { call } = useAdmin();
  const url = `/api/admin/orders/${id}`;
  return <div className="flex flex-wrap justify-end gap-1.5">
    {status === "pending" && provider === "stripe" && <button className="btn btn-glass btn-xs" onClick={() => call("PATCH", url, { action: "sync" }, "Consultado na Stripe")}>Consultar Stripe</button>}
    {status !== "paid" && status !== "refunded" && <ConfirmBtn className="btn btn-glass btn-xs" ask="Marcar pago?" onConfirm={() => call("PATCH", url, { action: "mark_paid" }, "Marcado como pago")}>Marcar pago</ConfirmBtn>}
    {status === "pending" && <ConfirmBtn onConfirm={() => call("PATCH", url, { action: "cancel" }, "Cancelado")}>Cancelar</ConfirmBtn>}
    {status === "paid" && <ConfirmBtn ask="Tirar créditos?" onConfirm={() => call("PATCH", url, { action: "refund" }, "Marcado como estornado")}>Estornar</ConfirmBtn>}
  </div>;
}

export function ManualCredit() {
  const { call } = useAdmin();
  const [f, setF] = useState({ email: "", credits: "20", amount: "0", note: "Crédito manual" });
  const [open, setOpen] = useState(false);
  if (!open) return <button className="btn btn-glass btn-sm" onClick={() => setOpen(true)}><Plus size={15} />Lançar crédito manual</button>;
  return <div className="card card-pad flex flex-col gap-3" style={{ maxWidth: 640 }}>
    <h3 style={{ margin: 0, fontSize: 15 }}>Lançar crédito manual</h3>
    <p className="muted" style={{ margin: 0, fontSize: 13 }}>Para vendas por fora (PIX direto, cortesia, parceria). Cria um pedido já pago e soma os créditos na conta.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="E-mail da conta"><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Descrição"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Field label="Créditos (prompts)"><input className="input" type="number" value={f.credits} onChange={(e) => setF({ ...f, credits: e.target.value })} /></Field>
      <Field label="Valor recebido (R$)" hint="0 para cortesia."><input className="input" type="number" step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
    </div>
    <div className="flex gap-2"><button className="btn btn-primary btn-sm" onClick={async () => { if (await call("POST", "/api/admin/orders", { email: f.email, credits: Number(f.credits), amount_cents: Math.round(Number(f.amount.replace(",", ".")) * 100), note: f.note }, "Crédito lançado")) setOpen(false); }}>Lançar</button><button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Fechar</button></div>
  </div>;
}
