"use client";
import { useState } from "react";
import { Save } from "lucide-react";
import { Field, useAdmin } from "./ui";

type Site = { announcement: string; heroTitle: string; heroAccent: string; heroSub: string; supportEmail: string; whatsapp: string };

export function SiteForm({ init }: { init: Site }) {
  const { call } = useAdmin();
  const [f, setF] = useState(init);
  const set = (k: keyof Site) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return <div className="card card-pad flex flex-col gap-4">
    <Field label="Faixa de anúncio (topo da landing)" hint="Deixe vazio para esconder."><input className="input" value={f.announcement} onChange={set("announcement")} /></Field>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Título principal"><input className="input" value={f.heroTitle} onChange={set("heroTitle")} /></Field>
      <Field label="Destaque do título (em itálico, laranja)"><input className="input" value={f.heroAccent} onChange={set("heroAccent")} /></Field>
    </div>
    <Field label="Texto de apoio"><textarea className="textarea" style={{ minHeight: 90 }} value={f.heroSub} onChange={set("heroSub")} /></Field>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="E-mail de suporte"><input className="input" value={f.supportEmail} onChange={set("supportEmail")} /></Field>
      <Field label="WhatsApp de suporte" hint="Só números com DDI, ex.: 5511999999999"><input className="input" value={f.whatsapp} onChange={set("whatsapp")} /></Field>
    </div>
    <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => call("POST", "/api/admin/settings", { key: "site", value: f }, "Textos salvos")}><Save size={14} />Salvar</button>
  </div>;
}
