import Link from "next/link";
import { ArrowRight, AudioLines, KeyRound, Layers, PlusCircle, Sparkles, Store, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { PromptCard } from "@/components/prompts/PromptCard";
import { ElevenTutorial } from "@/components/ElevenTutorial";

export const metadata = { title: "Início" };

export default async function Home() {
  const u = await requireUser();
  const [unl, mine, narr, featured] = await Promise.all([
    db().from("mp_unlocks").select("prompt_id", { count: "exact", head: true }).eq("user_id", u.id),
    db().from("mp_prompts").select("id", { count: "exact", head: true }).eq("author_id", u.id),
    db().from("mp_narrations").select("id", { count: "exact", head: true }).eq("user_id", u.id),
    db().from("mp_prompts").select(PROMPT_LIST_COLS).eq("is_library", true).eq("status", "active").eq("featured", true).order("number").limit(8),
  ]);
  const { data: recent } = await db().from("mp_unlocks").select(`created_at, p:mp_prompts(${PROMPT_LIST_COLS})`).eq("user_id", u.id).order("created_at", { ascending: false }).limit(4);
  const first = (u.name || "").split(" ")[0];
  return <div className="flex flex-col gap-8">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="page-title">Olá{first ? `, ${first}` : ""} <span className="serif grad-text" style={{ fontStyle: "italic" }}>vamos criar.</span></h1>
        <p className="page-sub">Escolha um estilo, gere a narração e cole no Claude.</p></div>
      <Link href="/app/loja" className="btn btn-primary">Abrir a loja <ArrowRight size={16} /></Link>
    </header>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[[Sparkles, "Créditos disponíveis", u.credits, "/app/planos"], [Layers, "Prompts na coleção", unl.count ?? 0, "/app/meus-prompts"], [Users, "Criados por você", mine.count ?? 0, "/app/criar"], [AudioLines, "Narrações geradas", narr.count ?? 0, "/app/narracao"]].map(([I, l, v, h]) => { const Icon = I as typeof Sparkles; return <Link key={l as string} href={h as string} className="card stat prompt-card"><small><Icon size={14} />{l as string}</small><strong>{v as number}</strong></Link>; })}
    </section>
    {!u.eleven_key_hint && <section className="card card-pad flex flex-wrap items-center gap-4" style={{ borderColor: "color-mix(in srgb, #22d3ee 35%, var(--border))" }}>
      <span className="plan-icon" style={{ ["--plan-accent" as string]: "#22d3ee" }}><KeyRound size={20} /></span>
      <div style={{ flex: 1, minWidth: 240 }}><strong>Conecte sua chave do ElevenLabs</strong><p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>Para escolher vozes, ouvir prévias e gerar a narração dos seus vídeos aqui.</p></div>
      <ElevenTutorial /><Link href="/app/perfil" className="btn btn-glass btn-sm">Conectar agora</Link>
    </section>}
    {u.credits === 0 && (unl.count ?? 0) === 0 && <section className="card card-pad glow-border" style={{ textAlign: "center", padding: 34 }}>
      <h2 style={{ margin: 0, fontSize: 26, letterSpacing: "-.03em" }}>Comece seu acervo</h2>
      <p className="muted" style={{ margin: "8px auto 18px", maxWidth: 520 }}>Escolha um pacote de 20, 100 ou 200 prompts e libere os estilos que quiser. Pagamento único, no cartão ou PIX.</p>
      <Link href="/app/planos" className="btn btn-primary">Ver pacotes <ArrowRight size={16} /></Link>
    </section>}
    {(recent?.length ?? 0) > 0 && <section>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 19, margin: 0 }}>Liberados recentemente</h2><Link href="/app/meus-prompts" className="muted" style={{ fontSize: 14 }}>Ver todos →</Link></div>
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))" }}>{recent!.map((r) => { const p = r.p as unknown as PromptRow; return p && <PromptCard key={p.id} p={p} owned />; })}</div>
    </section>}
    <section>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 19, margin: 0 }}>Destaques do acervo</h2><Link href="/app/loja" className="muted" style={{ fontSize: 14 }}>Ver os 200 →</Link></div>
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))" }}>{((featured.data ?? []) as PromptRow[]).map((p) => <PromptCard key={p.id} p={p} />)}</div>
    </section>
    <section className="grid gap-4 md:grid-cols-3">
      {[[Store, "Loja do acervo", "200 estilos em 20 categorias.", "/app/loja"], [Users, "Comunidade", "Pegue e avalie estilos de outros criadores.", "/app/comunidade"], [PlusCircle, "Criar prompt", "Publique seu próprio JSON.", "/app/criar"]].map(([I, t, d, h]) => { const Icon = I as typeof Store; return <Link key={t as string} href={h as string} className="card card-pad prompt-card flex items-center gap-4"><span className="plan-icon" style={{ ["--plan-accent" as string]: "var(--accent)" }}><Icon size={20} /></span><span><strong>{t as string}</strong><p className="muted" style={{ margin: "3px 0 0", fontSize: 13 }}>{d as string}</p></span></Link>; })}
    </section>
  </div>;
}
