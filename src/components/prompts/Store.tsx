"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, SearchX, Unlock } from "lucide-react";
import { PromptCard } from "./PromptCard";
import { toast } from "../ui/toast";
import type { PromptRow } from "@/lib/data";

export function Store({ items, owned, credits }: { items: PromptRow[]; owned: string[]; credits: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [own, setOwn] = useState(() => new Set(owned));
  const [cr, setCr] = useState(credits);
  async function unlock(p: PromptRow) {
    if (cr <= 0) { router.push("/app/planos"); return; }
    setBusy(p.id);
    const res = await fetch("/api/prompts/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
    const d = await res.json() as { ok?: boolean; status?: string; error?: string };
    setBusy(null);
    if (!res.ok) { toast(d.error ?? "Não deu certo."); if (res.status === 402) router.push("/app/planos"); return; }
    setOwn(new Set([...own, p.id])); if (d.status === "ok") setCr(cr - 1);
    toast(`“${p.title}” liberado!`); router.refresh();
  }
  if (!items.length) return <div className="card empty"><span className="ring"><SearchX size={28} /></span><strong>Nada por aqui com esses filtros.</strong><p className="muted" style={{ margin: 0, fontSize: 14 }}>Tente outra busca ou limpe os filtros.</p><Link href="/app/loja" className="btn btn-glass btn-sm">Limpar filtros</Link></div>;
  return <div className="pgrid">
    {items.map((p) => <PromptCard key={p.id} p={p} owned={own.has(p.id)} footer={own.has(p.id)
      ? <Link href={`/app/prompt/${p.slug}`} className="btn btn-glass btn-sm" style={{ marginTop: 6 }}>Abrir molde</Link>
      : <button className="btn btn-primary btn-sm" style={{ marginTop: 6 }} disabled={busy === p.id} onClick={() => unlock(p)}>{busy === p.id ? <Loader2 size={14} className="spin" /> : <Unlock size={14} />}{cr > 0 ? "Liberar · 1 crédito" : "Comprar créditos"}</button>} />)}
  </div>;
}
