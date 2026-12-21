import Link from "next/link";
import { AudioLines, Sparkles, Store as StoreIcon, User } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PAGE_SIZE, PROMPT_LIST_COLS, libraryCategories, pageOf, searchTerm, type PromptRow } from "@/lib/data";
import { unlockedIds } from "@/lib/prompts";
import { Store } from "@/components/prompts/Store";
import { Pager } from "@/components/ui/Pager";
import { SearchBox } from "@/components/ui/SearchBox";

export const metadata = { title: "Loja do acervo" };
type SP = { q?: string; cat?: string; show?: string; narr?: string; page?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const page = pageOf(sp.page); const q = searchTerm(sp.q);
  const [own, cats] = await Promise.all([unlockedIds(u.id), libraryCategories()]);
  let qb = db().from("mp_prompts").select(PROMPT_LIST_COLS, { count: "exact" }).eq("is_library", true).eq("status", "active");
  if (sp.cat) qb = qb.eq("category", sp.cat);
  if (q) qb = qb.or(`title.ilike.%${q}%,summary.ilike.%${q}%,category.ilike.%${q}%`);
  if (sp.narr === "ready" || sp.narr === "custom") qb = qb.eq("narration_mode", sp.narr);
  const ownIds = [...own];
  if (sp.show === "owned") qb = ownIds.length ? qb.in("id", ownIds) : qb.eq("id", "00000000-0000-0000-0000-000000000000");
  if (sp.show === "locked" && ownIds.length) qb = qb.not("id", "in", `(${ownIds.join(",")})`);
  const { data, count } = await qb.order("video_url", { ascending: true, nullsFirst: false }).order("featured", { ascending: false }).order("number").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const link = (o: Partial<SP>) => { const n = new URLSearchParams(); const m = { q: sp.q, cat: sp.cat, show: sp.show, narr: sp.narr, ...o }; Object.entries(m).forEach(([k, v]) => v && n.set(k, v)); const s = n.toString(); return `/app/loja${s ? `?${s}` : ""}`; };
  const total = cats.reduce((s, c) => s + c.n, 0);
  return <div className="flex flex-col gap-5">
    <header className="hero-card flex flex-wrap items-end justify-between gap-4">
      <div><span className="eyebrow"><StoreIcon size={13} /> Loja do acervo</span><h1 className="page-title" style={{ marginTop: 10 }}>{total} moldes de vídeo <span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>prontos para postar.</span></h1>
        <p className="page-sub" style={{ maxWidth: 640 }}>Cada estilo é um JSON de vídeo completo. Na hora de usar, você escolhe: narração pronta (vem o .mp3, quando o estilo tiver) ou personalizada (vem o roteiro .txt para gravar, ou gere no ElevenLabs).</p></div>
      <Link href="/app/planos" className="chip chip-accent" style={{ height: 38, padding: "0 14px" }}><Sparkles size={14} /> {u.credits} créditos · comprar mais</Link>
    </header>
    <div className="toolbar">
      <SearchBox placeholder="Buscar estilo, cenário, efeito…" />
      <div className="tabs">{[["", "Todos"], ["locked", "Bloqueados"], ["owned", "Liberados"]].map(([k, l]) => <Link key={k} href={link({ show: k || undefined })} className={(sp.show ?? "") === k ? "on" : ""}>{l}</Link>)}</div>
      <div className="tabs">{[["", "Toda narração", null], ["ready", "Pronta", AudioLines], ["custom", "Personalizada", User]].map(([k, l, I]) => { const Icon = I as typeof User | null; return <Link key={k as string} href={link({ narr: (k as string) || undefined })} className={(sp.narr ?? "") === k ? "on" : ""}>{Icon && <Icon size={13} />}{l as string}</Link>; })}</div>
    </div>
    <div className="tabs" style={{ alignSelf: "flex-start" }}>
      <Link href={link({ cat: undefined })} className={!sp.cat ? "on" : ""}>Todas <span className="n">{total}</span></Link>
      {cats.sort((a, b) => a.category.localeCompare(b.category)).map((c) => <Link key={c.category} href={link({ cat: c.category })} className={sp.cat === c.category ? "on" : ""}>{c.category} <span className="n">{c.n}</span></Link>)}
    </div>
    <p className="muted" style={{ fontSize: 13, margin: 0 }}>{count ?? 0} estilos{q ? ` para “${q}”` : ""} · página {page} de {pages}</p>
    <Store items={(data ?? []) as PromptRow[]} owned={ownIds} credits={u.credits} />
    <Pager page={page} pages={pages} base="/app/loja" params={{ q: sp.q, cat: sp.cat, show: sp.show, narr: sp.narr }} />
  </div>;
}
