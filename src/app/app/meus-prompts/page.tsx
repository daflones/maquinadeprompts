import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { PromptCard } from "@/components/prompts/PromptCard";

export const metadata = { title: "Meus prompts" };
export default async function Page() {
  const u = await requireUser();
  const { data } = await db().from("mp_unlocks").select(`source,created_at,p:mp_prompts(${PROMPT_LIST_COLS})`).eq("user_id", u.id).order("created_at", { ascending: false });
  const rows = (data ?? []).map((r) => ({ source: r.source as string, p: r.p as unknown as PromptRow })).filter((r) => r.p);
  const groups: [string, string][] = [["purchase", "Do acervo"], ["author", "Criados por mim"], ["community", "Pegos na comunidade"], ["admin", "Presentes do admin"]];
  return <div className="flex flex-col gap-8">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">Meus prompts</h1><p className="page-sub">{rows.length} na sua coleção.</p></div>
      <Link href="/app/loja" className="btn btn-primary btn-sm">Liberar mais <ArrowRight size={15} /></Link></header>
    {rows.length === 0 && <div className="card card-pad" style={{ textAlign: "center", padding: 40 }}><p className="muted">Sua coleção está vazia. Libere estilos na loja ou pegue na comunidade.</p><Link href="/app/loja" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Abrir a loja</Link></div>}
    {groups.map(([k, label]) => { const list = rows.filter((r) => r.source === k); return list.length > 0 && <section key={k}>
      <h2 style={{ fontSize: 17, margin: "0 0 14px" }}>{label} <span className="muted" style={{ fontWeight: 400 }}>· {list.length}</span></h2>
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>{list.map(({ p }) => <PromptCard key={p.id} p={p} owned />)}</div>
    </section>; })}
  </div>;
}
