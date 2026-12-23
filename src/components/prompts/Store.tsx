import Link from "next/link";
import { SearchX, Unlock } from "lucide-react";
import { PromptCard } from "./PromptCard";
import type { PromptRow } from "@/lib/data";

export function Store({ items, all, owned }: { items: PromptRow[]; all: boolean; owned: string[] }) {
  if (!items.length) return <div className="card empty"><span className="ring"><SearchX size={28} /></span><strong>Nada por aqui com esses filtros.</strong><p className="muted" style={{ margin: 0, fontSize: 14 }}>Tente outra busca ou limpe os filtros.</p><Link href="/app/loja" className="btn btn-glass btn-sm">Limpar filtros</Link></div>;
  const own = new Set(owned);
  return <div className="pgrid">
    {items.map((p) => { const open = all || own.has(p.id); return <PromptCard key={p.id} p={p} owned={open} footer={open
      ? <Link href={`/app/prompt/${p.slug}`} className="btn btn-glass btn-sm" style={{ marginTop: 6 }}>Abrir prompt</Link>
      : <Link href="/app/planos" className="btn btn-primary btn-sm" style={{ marginTop: 6 }}><Unlock size={14} /> Liberar todos</Link>} />; })}
  </div>;
}
