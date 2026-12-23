import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { libraryCategories, PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { PromptRowActions } from "@/components/admin/PromptAdmin";

export const metadata = { title: "Acervo" };
const PER = 40;

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; c?: string; s?: string; p?: string }> }) {
  const { q = "", c = "", s = "", p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  let query = db().from("mp_prompts").select(PROMPT_LIST_COLS, { count: "exact" }).eq("is_library", true).order("number", { ascending: true, nullsFirst: false }).range((page - 1) * PER, page * PER - 1);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`title.ilike.%${term}%,summary.ilike.%${term}%`);
  if (c) query = query.eq("category", c);
  if (s) query = query.eq("status", s);
  const [{ data, count }, cats] = await Promise.all([query, libraryCategories()]);
  const rows = (data ?? []) as unknown as PromptRow[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ q, c, s, ...o }).toString();
  return <div className="flex flex-col gap-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">Acervo</h1><p className="page-sub">{count ?? 0} estilos. Cada um é um JSON de vídeo completo, liberado para quem tem acesso total.</p></div><Link href="/admin/acervo/novo" className="btn btn-primary btn-sm"><Plus size={15} />Adicionar prompt</Link></header>
    <form className="flex flex-wrap items-center gap-2">
      <div style={{ position: "relative", flex: "1 1 260px" }}><Search size={15} className="muted" style={{ position: "absolute", left: 13, top: 14 }} /><input name="q" defaultValue={q} className="input" placeholder="Buscar por título ou resumo" style={{ paddingLeft: 36 }} /></div>
      <select name="c" defaultValue={c} className="select" style={{ width: 220 }}><option value="">Todas as categorias</option>{cats.map((x) => <option key={x.category} value={x.category}>{x.category} ({x.n})</option>)}</select>
      <select name="s" defaultValue={s} className="select" style={{ width: 150 }}><option value="">Qualquer status</option><option value="active">Ativos</option><option value="hidden">Ocultos</option><option value="removed">Removidos</option></select>
      <button className="btn btn-glass btn-sm">Filtrar</button>
    </form>
    <div className="table-wrap"><table className="table">
      <thead><tr><th>#</th><th>Estilo</th><th>Categoria</th><th>Duração</th><th>Nota</th><th>Status</th><th></th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}>
        <td className="muted">{r.number ?? "—"}</td>
        <td><div className="flex items-center gap-2.5"><span className="flex" style={{ borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>{(r.palette ?? []).slice(0, 4).map((h, i) => <span key={i} style={{ width: 8, height: 26, background: h }} />)}</span><span><Link href={`/admin/acervo/${r.id}`} style={{ color: "var(--white)", fontWeight: 500 }}>{r.title}</Link><br /><span className="muted" style={{ fontSize: 12 }}>{r.summary.slice(0, 80)}</span></span></div></td>
        <td>{r.category}</td><td>{r.duration_s ? `${r.duration_s}s` : "—"}</td><td>{r.rating_count ? `${Number(r.rating_avg).toFixed(1)} (${r.rating_count})` : "—"}</td>
        <td><span className={`chip ${r.status === "active" ? "chip-ok" : r.status === "removed" ? "chip-danger" : ""}`} style={{ fontSize: 11 }}>{{ active: "Ativo", hidden: "Oculto", removed: "Removido" }[r.status] ?? r.status}</span></td>
        <td><PromptRowActions p={r} /></td>
      </tr>)}</tbody>
    </table></div>
    {pages > 1 && <div className="flex items-center justify-center gap-2">{page > 1 && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page - 1) })}>Anterior</Link>}<span className="muted" style={{ fontSize: 13 }}>Página {page} de {pages}</span>{page < pages && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page + 1) })}>Próxima</Link>}</div>}
  </div>;
}
