import Link from "next/link";
import { db } from "@/lib/db";
import { dateTimeBR } from "@/lib/format";
import { CommentActions, PromptRowActions } from "@/components/admin/PromptAdmin";

export const metadata = { title: "Comunidade" };

export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "" } = await searchParams;
  let q = db().from("mp_prompts").select("id,slug,title,category,status,featured,is_library,available,visibility,rating_avg,rating_count,grabs,created_at,u:mp_users!mp_prompts_author_id_fkey(email,name)")
    .eq("is_library", false).order("created_at", { ascending: false }).limit(200);
  if (s) q = q.eq("status", s); else q = q.neq("status", "removed");
  const [{ data }, { data: comments }] = await Promise.all([q,
    db().from("mp_comments").select("id,body,hidden,created_at,u:mp_users(email),p:mp_prompts(slug,title)").order("created_at", { ascending: false }).limit(60)]);
  const tabs: [string, string][] = [["", "Ativos e ocultos"], ["active", "Ativos"], ["hidden", "Ocultos"], ["removed", "Removidos"]];
  return <div className="flex flex-col gap-6">
    <header><h1 className="page-title">Comunidade</h1><p className="page-sub">Prompts que os usuários publicaram. Destaque, oculte, edite, remova ou leve os melhores para o acervo.</p></header>
    <div className="flex flex-wrap gap-2">{tabs.map(([k, l]) => <Link key={k} href={`?s=${k}`} className={`chip${s === k ? " chip-accent" : ""}`}>{l}</Link>)}</div>
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Prompt</th><th>Autor</th><th>Visibilidade</th><th>Nota</th><th>Pegaram</th><th>Criado</th><th></th></tr></thead>
      <tbody>{(data ?? []).map((p) => { const u = p.u as unknown as { email: string; name: string } | null; return <tr key={p.id}>
        <td><Link href={`/app/prompt/${p.slug}`} style={{ color: "var(--white)", fontWeight: 500 }}>{p.title}</Link>{p.featured && <span className="chip chip-accent" style={{ fontSize: 10.5, marginLeft: 6, padding: "1px 7px" }}>destaque</span>}{p.status !== "active" && <span className="chip" style={{ fontSize: 10.5, marginLeft: 6, padding: "1px 7px" }}>{p.status === "hidden" ? "oculto" : "removido"}</span>}<br /><span className="muted" style={{ fontSize: 12 }}>{p.category}</span></td>
        <td>{u?.name || "—"}<br /><span className="muted" style={{ fontSize: 12 }}>{u?.email}</span></td>
        <td>{p.visibility === "community" ? (p.available ? "Pública" : "Pública, fechada") : "Privada"}</td>
        <td>{p.rating_count ? `${Number(p.rating_avg).toFixed(1)} (${p.rating_count})` : "—"}</td><td>{p.grabs}</td><td>{dateTimeBR(p.created_at)}</td>
        <td><PromptRowActions p={p} community /></td>
      </tr>; })}
      {!data?.length && <tr><td colSpan={7} className="muted" style={{ textAlign: "center", padding: 30 }}>Nenhum prompt da comunidade ainda.</td></tr>}</tbody>
    </table></div>
    <section className="flex flex-col gap-3">
      <h2 style={{ fontSize: 18, margin: 0 }}>Comentários recentes</h2>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Comentário</th><th>Em</th><th>Autor</th><th>Data</th><th></th></tr></thead>
        <tbody>{(comments ?? []).map((c) => { const p = c.p as unknown as { slug: string; title: string } | null; return <tr key={c.id} style={{ opacity: c.hidden ? 0.55 : 1 }}>
          <td style={{ maxWidth: 420, color: "var(--white)" }}>{c.body}</td><td>{p ? <Link href={`/app/prompt/${p.slug}`}>{p.title}</Link> : "—"}</td>
          <td className="muted">{(c.u as unknown as { email: string } | null)?.email}</td><td>{dateTimeBR(c.created_at)}</td>
          <td><CommentActions id={c.id} hidden={c.hidden} /></td>
        </tr>; })}
        {!comments?.length && <tr><td colSpan={5} className="muted" style={{ textAlign: "center", padding: 24 }}>Sem comentários.</td></tr>}</tbody>
      </table></div>
    </section>
  </div>;
}
