import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Paginação por link (?page=N), mantendo os outros filtros. */
export function Pager({ page, pages, base, params }: { page: number; pages: number; base: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (n: number) => { const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); }); if (n > 1) q.set("page", String(n)); const s = q.toString(); return `${base}${s ? `?${s}` : ""}`; };
  const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const list = [...nums].sort((a, b) => a - b);
  const out: (number | "…")[] = []; list.forEach((n, i) => { if (i && n - list[i - 1] > 1) out.push("…"); out.push(n); });
  return <nav className="pager" aria-label="Páginas">
    <Link href={href(page - 1)} className={page <= 1 ? "dis" : ""} aria-label="Anterior"><ChevronLeft size={16} /></Link>
    {out.map((n, i) => n === "…" ? <span key={`e${i}`} style={{ border: 0 }}>…</span> : <Link key={n} href={href(n)} className={n === page ? "on" : ""} aria-current={n === page ? "page" : undefined}>{n}</Link>)}
    <Link href={href(page + 1)} className={page >= pages ? "dis" : ""} aria-label="Próxima"><ChevronRight size={16} /></Link>
  </nav>;
}
