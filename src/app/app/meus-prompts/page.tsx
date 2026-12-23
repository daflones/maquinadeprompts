import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Layers, PlusCircle, Store, Users, Gift, PenLine } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PAGE_SIZE, PROMPT_LIST_COLS, libraryCategories, pageOf, searchTerm, type PromptRow } from "@/lib/data";
import { collection, collectionFilter } from "@/lib/prompts";
import { PromptCard } from "@/components/prompts/PromptCard";
import { OwnerQuick } from "@/components/prompts/OwnerQuick";
import { Pager } from "@/components/ui/Pager";
import { SearchBox } from "@/components/ui/SearchBox";

export const metadata = { title: "Meus prompts" };
type SP = { tab?: string; vis?: string; q?: string; page?: string };
const TABS: [string, string, typeof Layers, string[]][] = [
  ["", "Todos", Layers, ["purchase", "admin", "community", "author"]],
  ["acervo", "Do acervo", Store, ["purchase", "admin"]],
  ["comunidade", "Da comunidade", Users, ["community"]],
  ["criados", "Criados por mim", PenLine, ["author"]],
];
const ACERVO = ["purchase", "admin"];
const ORIGIN: Record<string, string> = { purchase: "acervo", admin: "presente", community: "comunidade", author: "criado por você" };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const tab = TABS.find((t) => t[0] === (sp.tab ?? "")) ?? TABS[0];
  const page = pageOf(sp.page); const q = searchTerm(sp.q);
  const [{ all, src }, cats] = await Promise.all([collection(u), libraryCategories()]);
  const lib = all ? cats.reduce((s, c) => s + c.n, 0) : 0;
  const counts = Object.fromEntries(TABS.map(([k, , , s]) => {
    const own = [...src.values()].filter((v) => s.includes(v) && !(all && ACERVO.includes(v))).length;
    return [k, own + (s.includes("purchase") ? lib : 0)];
  }));
  const ids = [...src].filter(([, s]) => tab[3].includes(s)).map(([id]) => id);
  const mine = collectionFilter(ids, all && tab[3].includes("purchase"));
  let list: PromptRow[] = []; let count = 0;
  if (mine) {
    let qb = db().from("mp_prompts").select(PROMPT_LIST_COLS, { count: "exact" }).or(mine).neq("status", "removed");
    if (q) qb = qb.or(`title.ilike.%${q}%,summary.ilike.%${q}%,category.ilike.%${q}%`);
    if (tab[0] === "criados" && (sp.vis === "public" || sp.vis === "hidden")) qb = qb.eq("visibility", sp.vis === "public" ? "community" : "private");
    const r = await qb.order("updated_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    list = (r.data ?? []) as PromptRow[]; count = r.count ?? 0;
  }
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const link = (o: Partial<SP>) => { const n = new URLSearchParams(); Object.entries({ tab: sp.tab, vis: sp.vis, q: sp.q, ...o }).forEach(([k, v]) => v && n.set(k, v)); const s = n.toString(); return `/app/meus-prompts${s ? `?${s}` : ""}`; };
  return <div className="flex flex-col gap-5">
    <header className="hero-card flex flex-wrap items-end justify-between gap-4">
      <div><span className="eyebrow"><Layers size={13} /> Biblioteca</span><h1 className="page-title" style={{ marginTop: 10 }}>Meus prompts</h1>
        <p className="page-sub">{counts[""]} na sua coleção · {counts.acervo} do acervo · {counts.comunidade} da comunidade · {counts.criados} criados por você.</p></div>
      <div className="flex gap-2 flex-wrap"><Link href="/app/criar" className="btn btn-glass btn-sm"><PlusCircle size={15} /> Criar</Link><Link href={all ? "/app/loja" : "/app/planos"} className="btn btn-primary btn-sm">{all ? "Ver o acervo" : "Liberar todos"} <ArrowRight size={15} /></Link></div>
    </header>
    <div className="toolbar">
      <div className="tabs">{TABS.map(([k, l, I]) => <Link key={k} href={link({ tab: k || undefined, vis: undefined, page: undefined })} className={tab[0] === k ? "on" : ""}><I size={13} />{l}<span className="n">{counts[k]}</span></Link>)}</div>
      <SearchBox placeholder="Buscar na minha coleção…" />
      {tab[0] === "criados" && <div className="tabs">{[["", "Todos", null], ["public", "Públicos", Eye], ["hidden", "Ocultos", EyeOff]].map(([k, l, I]) => { const Icon = I as typeof Eye | null; return <Link key={k as string} href={link({ vis: (k as string) || undefined })} className={(sp.vis ?? "") === k ? "on" : ""}>{Icon && <Icon size={13} />}{l as string}</Link>; })}</div>}
    </div>
    {list.length === 0 ? <div className="card empty"><span className="ring">{tab[0] === "criados" ? <PenLine size={28} /> : tab[0] === "comunidade" ? <Users size={28} /> : <Gift size={28} />}</span>
      <strong>{q ? "Nada encontrado." : tab[0] === "criados" ? "Você ainda não criou nenhum prompt." : tab[0] === "comunidade" ? "Você ainda não pegou nada da comunidade." : "Sua coleção está vazia."}</strong>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>{tab[0] === "criados" ? "Publique seu primeiro JSON de vídeo e compartilhe (ou deixe só para você)." : "Um pagamento só libera o acervo inteiro e a comunidade."}</p>
      <Link href={tab[0] === "criados" ? "/app/criar" : tab[0] === "comunidade" ? "/app/comunidade" : all ? "/app/loja" : "/app/planos"} className="btn btn-primary btn-sm">{tab[0] === "criados" ? "Criar prompt" : tab[0] === "comunidade" ? "Abrir a comunidade" : all ? "Abrir o acervo" : "Liberar acesso"}</Link></div>
      : <div className="pgrid">{list.map((p) => { const s = src.get(p.id) ?? "purchase"; return <PromptCard key={p.id} p={p} owned origin={ORIGIN[s]} actions={s === "author" ? <OwnerQuick id={p.id} slug={p.slug} visibility={p.visibility} /> : undefined} />; })}</div>}
    <Pager page={page} pages={pages} base="/app/meus-prompts" params={{ tab: sp.tab, vis: sp.vis, q: sp.q }} />
  </div>;
}
