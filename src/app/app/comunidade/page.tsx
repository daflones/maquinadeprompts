import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { PromptCard } from "@/components/prompts/PromptCard";

export const metadata = { title: "Comunidade" };
const SORTS: Record<string, [string, boolean]> = { recentes: ["created_at", false], avaliados: ["rating_avg", false], pegos: ["grabs", false] };

export default async function Page({ searchParams }: { searchParams: Promise<{ ordem?: string; q?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const ordem = sp.ordem && SORTS[sp.ordem] ? sp.ordem : "recentes";
  let q = db().from("mp_prompts").select(`${PROMPT_LIST_COLS},author:mp_users!mp_prompts_author_id_fkey(name)`).eq("is_library", false).eq("visibility", "community").eq("status", "active")
    .order(SORTS[ordem][0], { ascending: SORTS[ordem][1] }).limit(120);
  if (sp.q) q = q.ilike("title", `%${sp.q.replace(/[%_]/g, "")}%`);
  const { data } = await q;
  const list = (data ?? []) as unknown as (PromptRow & { author: { name: string } | null })[];
  return <div className="flex flex-col gap-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="page-title">Comunidade</h1><p className="page-sub">Estilos criados por outras pessoas. Pegue os disponíveis, avalie e comente.</p></div>
      <Link href="/app/criar" className="btn btn-primary btn-sm"><PlusCircle size={15} /> Publicar o meu</Link>
    </header>
    <form className="card flex flex-wrap items-center gap-3" style={{ padding: 12 }}>
      <input className="input" style={{ flex: "1 1 240px" }} name="q" defaultValue={sp.q ?? ""} placeholder="Buscar pelo título…" />
      <select className="select" style={{ width: 200 }} name="ordem" defaultValue={ordem}><option value="recentes">Mais recentes</option><option value="avaliados">Mais bem avaliados</option><option value="pegos">Mais pegos</option></select>
      <button className="btn btn-glass btn-sm">Filtrar</button>
    </form>
    {list.length === 0 ? <div className="card card-pad" style={{ textAlign: "center", padding: 44 }}><p className="muted" style={{ margin: "0 0 14px" }}>Ainda não há prompts publicados aqui. Que tal ser o primeiro?</p><Link href="/app/criar" className="btn btn-primary btn-sm">Criar prompt</Link></div>
      : <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
        {list.map((p) => <PromptCard key={p.id} p={p} footer={<span className="muted" style={{ fontSize: 12 }}>por {p.author?.name ?? "—"}{!p.available && " · indisponível"}</span>} />)}
      </div>}
  </div>;
}
