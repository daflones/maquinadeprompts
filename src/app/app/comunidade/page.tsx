import Link from "next/link";
import { AudioLines, Flame, PlusCircle, Star, Download, Users, User, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PAGE_SIZE, PROMPT_LIST_COLS, pageOf, searchTerm, type PromptRow } from "@/lib/data";
import { hasLibrary } from "@/lib/prompts";
import { PromptCard } from "@/components/prompts/PromptCard";
import { Pager } from "@/components/ui/Pager";
import { SearchBox } from "@/components/ui/SearchBox";

export const metadata = { title: "Comunidade" };
const SORTS: Record<string, [string, string, typeof Star]> = { recentes: ["created_at", "Recentes", Sparkles], avaliados: ["rating_avg", "Mais bem avaliados", Star], pegos: ["grabs", "Mais pegos", Flame] };
type SP = { ordem?: string; q?: string; narr?: string; page?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser(); const all = hasLibrary(u);
  const sp = await searchParams;
  const ordem = sp.ordem && SORTS[sp.ordem] ? sp.ordem : "recentes";
  const page = pageOf(sp.page); const q = searchTerm(sp.q);
  let qb = db().from("mp_prompts").select(`${PROMPT_LIST_COLS},author:mp_users!mp_prompts_author_id_fkey(name,avatar_hue)`, { count: "exact" })
    .eq("is_library", false).eq("visibility", "community").eq("status", "active");
  if (q) qb = qb.or(`title.ilike.%${q}%,summary.ilike.%${q}%,category.ilike.%${q}%`);
  if (sp.narr === "ready" || sp.narr === "custom") qb = qb.eq("narration_mode", sp.narr);
  const { data, count } = await qb.order(SORTS[ordem][0], { ascending: false }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const { data: mine } = await db().from("mp_unlocks").select("prompt_id").eq("user_id", u.id).eq("source", "community");
  const got = new Set((!all ? [] : mine ?? []).map((r) => r.prompt_id as string));
  const list = (data ?? []) as unknown as (PromptRow & { author: { name: string; avatar_hue: number } | null })[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const link = (o: Partial<SP>) => { const n = new URLSearchParams(); Object.entries({ q: sp.q, ordem: sp.ordem, narr: sp.narr, ...o }).forEach(([k, v]) => v && n.set(k, v)); const s = n.toString(); return `/app/comunidade${s ? `?${s}` : ""}`; };
  return <div className="flex flex-col gap-5">
    <header className="hero-card flex flex-wrap items-end justify-between gap-4">
      <div><span className="eyebrow"><Users size={13} /> Comunidade</span><h1 className="page-title" style={{ marginTop: 10 }}>Feito por quem cria. <span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>{all ? "Pegue o que quiser." : "Incluída no acesso total."}</span></h1>
        <p className="page-sub" style={{ maxWidth: 640 }}>Baixe o JSON, gere a narração com as falas dele ou use a narração pronta quando o criador deixou o .mp3. Avalie e comente para os melhores subirem.{all ? " Sem custo extra: já está no seu acesso." : ""}</p></div>
      {all ? <Link href="/app/criar" className="btn btn-primary btn-sm"><PlusCircle size={15} /> Publicar o meu</Link>
        : <Link href="/app/planos" className="btn btn-primary"><Sparkles size={15} /> Liberar acesso</Link>}
    </header>
    <div className="toolbar">
      <SearchBox placeholder="Buscar na comunidade…" />
      <div className="tabs">{Object.entries(SORTS).map(([k, [, l, I]]) => <Link key={k} href={link({ ordem: k === "recentes" ? undefined : k })} className={ordem === k ? "on" : ""}><I size={13} />{l}</Link>)}</div>
      <div className="tabs">{[["", "Toda narração", null], ["ready", "Pronta (.mp3)", AudioLines], ["custom", "Personalizada", User]].map(([k, l, I]) => { const Icon = I as typeof User | null; return <Link key={k as string} href={link({ narr: (k as string) || undefined })} className={(sp.narr ?? "") === k ? "on" : ""}>{Icon && <Icon size={13} />}{l as string}</Link>; })}</div>
    </div>
    <p className="muted" style={{ fontSize: 13, margin: 0 }}>{count ?? 0} prompts{q ? ` para “${q}”` : ""} · página {page} de {pages}</p>
    {list.length === 0 ? <div className="card empty"><span className="ring"><Users size={28} /></span><strong>{q ? "Nada encontrado." : "Ainda não há prompts publicados aqui."}</strong>{all && <><p className="muted" style={{ margin: 0 }}>Que tal ser o primeiro a publicar?</p><Link href="/app/criar" className="btn btn-primary btn-sm">Criar prompt</Link></>}</div>
      : <div className="pgrid">
        {list.map((p) => <PromptCard key={p.id} p={p} owned={got.has(p.id)} origin={got.has(p.id) ? "na coleção" : undefined} footer={<span className="flex items-center gap-2 muted" style={{ fontSize: 12 }}>
          <span style={{ width: 18, height: 18, borderRadius: "50%", background: `hsl(${p.author?.avatar_hue ?? 200} 70% 50%)` }} />por {p.author_id === u.id ? "você" : p.author?.name ?? "—"}{!p.available && " · só ver"}<Download size={11} style={{ marginLeft: "auto" }} />{p.grabs}</span>} />)}
      </div>}
    <Pager page={page} pages={pages} base="/app/comunidade" params={{ q: sp.q, ordem: sp.ordem, narr: sp.narr }} />
  </div>;
}
