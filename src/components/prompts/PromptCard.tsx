import Link from "next/link";
import { Clock, Lock, Star, Unlock, Download } from "lucide-react";
import { Cover } from "../ui/Cover";
import type { PromptRow } from "@/lib/data";

export function PromptCard({ p, owned, href, footer }: { p: PromptRow; owned?: boolean; href?: string; footer?: React.ReactNode }) {
  return <article className="card prompt-card" style={{ padding: 10, display: "flex", flexDirection: "column" }}>
    <Link href={href ?? `/app/prompt/${p.slug}`}><Cover palette={p.palette} title={p.title} number={p.is_library ? p.number : null} demo={p.demo} /></Link>
    <div style={{ padding: "12px 6px 4px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
      <div className="flex items-center justify-between gap-2">
        <span className="muted" style={{ fontSize: 12 }}>{p.category}</span>
        {owned ? <span className="chip chip-ok" style={{ fontSize: 11, padding: "3px 8px" }}><Unlock size={11} /> liberado</span> : p.is_library ? <span className="chip" style={{ fontSize: 11, padding: "3px 8px" }}><Lock size={11} /> 1 crédito</span> : null}
      </div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--fg2)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.summary}</p>
      <div className="flex items-center gap-3 muted" style={{ fontSize: 12, marginTop: "auto" }}>
        {p.duration_s ? <span className="flex items-center gap-1"><Clock size={12} />{p.duration_s}s</span> : null}
        {p.rating_count > 0 && <span className="flex items-center gap-1"><Star size={12} style={{ color: "var(--accent2)" }} />{Number(p.rating_avg).toFixed(1)} ({p.rating_count})</span>}
        {!p.is_library && <span className="flex items-center gap-1"><Download size={12} />{p.grabs}</span>}
      </div>
      {footer}
    </div>
  </article>;
}
