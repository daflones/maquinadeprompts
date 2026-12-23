"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Pencil } from "lucide-react";
import { toast } from "../ui/toast";

/** Ações rápidas do criador no card: ocultar/mostrar na comunidade e editar. */
export function OwnerQuick({ id, slug, visibility }: { id: string; slug: string; visibility: string }) {
  const router = useRouter(); const [v, setV] = useState(visibility); const [busy, setBusy] = useState(false);
  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); setBusy(true); const nv = v === "community" ? "private" : "community";
    const r = await fetch(`/api/prompts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visibility: nv }) });
    setBusy(false); if (!r.ok) { toast(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "Não deu certo."); return; }
    setV(nv); toast(nv === "community" ? "Visível na comunidade" : "Oculto da comunidade"); router.refresh();
  }
  const btn: React.CSSProperties = { width: 34, height: 34, borderRadius: 11, background: "rgba(10,10,14,.7)", backdropFilter: "blur(8px)", borderColor: "rgba(255,255,255,.15)" };
  return <>
    <button className="icon-btn" style={btn} onClick={toggle} disabled={busy} title={v === "community" ? "Ocultar da comunidade" : "Mostrar na comunidade"} aria-label={v === "community" ? "Ocultar" : "Mostrar"}>
      {busy ? <Loader2 size={14} className="spin" /> : v === "community" ? <Eye size={15} /> : <EyeOff size={15} style={{ color: "#ffb3bf" }} />}</button>
    <Link className="icon-btn" style={btn} href={`/app/criar?edit=${slug}`} title="Editar" aria-label="Editar"><Pencil size={14} /></Link>
  </>;
}
