"use client";
import { useState } from "react";
import { Ban, Coins, KeyRound, MoreHorizontal, Shield, Trash2, Unlock } from "lucide-react";
import { ConfirmBtn, useAdmin } from "./ui";

type U = { id: string; email: string; name: string; role: string; credits: number; banned: boolean; eleven_key_hint: string | null };

export function UserActions({ u, self }: { u: U; self: boolean }) {
  const { call } = useAdmin();
  const [open, setOpen] = useState(false);
  const [delta, setDelta] = useState("20");
  const [pw, setPw] = useState("");
  const url = `/api/admin/users/${u.id}`;
  return <div style={{ position: "relative" }}>
    <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Ações"><MoreHorizontal size={16} /></button>
    {open && <div className="card" style={{ position: "absolute", right: 0, top: 40, zIndex: 20, width: 290, padding: 14, display: "flex", flexDirection: "column", gap: 10, background: "var(--panel)" }}>
      <div className="flex items-center gap-2"><Coins size={14} className="muted" />
        <input className="input" style={{ padding: "6px 10px" }} type="number" value={delta} onChange={(e) => setDelta(e.target.value)} aria-label="Créditos" />
        <button className="btn btn-glass btn-xs" onClick={() => call("PATCH", url, { action: "credits", delta: Number(delta) }, "Créditos ajustados")}>Somar</button>
      </div>
      <small className="muted" style={{ fontSize: 11.5, marginTop: -4 }}>Use número negativo para tirar créditos.</small>
      <button className="btn btn-glass btn-xs" onClick={() => call("PATCH", url, { action: "unlock_all" }, "Acervo inteiro liberado")}><Unlock size={13} />Liberar o acervo inteiro</button>
      <div className="flex items-center gap-2"><KeyRound size={14} className="muted" />
        <input className="input" style={{ padding: "6px 10px" }} type="text" placeholder="Nova senha (8+)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn btn-glass btn-xs" disabled={pw.length < 8} onClick={async () => { if (await call("PATCH", url, { action: "password", password: pw }, "Senha trocada")) setPw(""); }}>Trocar</button>
      </div>
      {!self && <div className="flex flex-wrap gap-2">
        <button className="btn btn-glass btn-xs" onClick={() => call("PATCH", url, { action: "role", role: u.role === "admin" ? "user" : "admin" }, "Papel alterado")}><Shield size={13} />{u.role === "admin" ? "Tirar admin" : "Tornar admin"}</button>
        <button className="btn btn-glass btn-xs" onClick={() => call("PATCH", url, { action: "ban", value: !u.banned }, u.banned ? "Conta reativada" : "Conta bloqueada")}><Ban size={13} />{u.banned ? "Desbloquear" : "Bloquear"}</button>
        {u.eleven_key_hint && <ConfirmBtn className="btn btn-glass btn-xs" onConfirm={() => call("DELETE", `/api/admin/eleven/${u.id}`, undefined, "Chave removida")}>Remover chave ElevenLabs</ConfirmBtn>}
        <ConfirmBtn className="btn btn-danger btn-xs" ask="Apagar de vez?" onConfirm={() => call("DELETE", url, undefined, "Conta apagada")}><Trash2 size={13} />Apagar conta</ConfirmBtn>
      </div>}
    </div>}
  </div>;
}
