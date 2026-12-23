import Link from "next/link";
import { ArrowRight, AudioLines, Braces, KeyRound, Layers, PenLine, Sparkles, Store, Users, Wand2, Clapperboard } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPT_LIST_COLS, getShowcase, libraryCategories, type PromptRow } from "@/lib/data";
import { hasLibrary } from "@/lib/prompts";
import { PromptCard } from "@/components/prompts/PromptCard";
import { ElevenTutorial } from "@/components/ElevenTutorial";
import { CountUp } from "@/components/fx/CountUp";
import { FlipCard } from "@/components/fx/FlipCard";
import { Tilt } from "@/components/fx/Tilt";

export const metadata = { title: "Início" };
const GOAL_LINE: Record<string, string> = {
  negocio: "Bora fazer o vídeo do seu negócio parar o scroll.", clientes: "Seus clientes vão achar que você tem um estúdio.", anuncios: "Criativos que prendem nos 2 primeiros segundos.",
  perfil: "Conteúdo de motion que ninguém no seu nicho faz.", explorar: "Explore à vontade: a máquina está ligada.",
};

export default async function Home() {
  const u = await requireUser();
  const [unl, mine, narr, featured, me, shows, cats] = await Promise.all([
    db().from("mp_unlocks").select("prompt_id", { count: "exact", head: true }).eq("user_id", u.id).eq("source", "community"),
    db().from("mp_prompts").select("id", { count: "exact", head: true }).eq("author_id", u.id),
    db().from("mp_narrations").select("id", { count: "exact", head: true }).eq("user_id", u.id),
    db().from("mp_prompts").select(PROMPT_LIST_COLS).eq("is_library", true).eq("status", "active").order("featured", { ascending: false }).order("number").limit(8),
    db().from("mp_users").select("onboarding").eq("id", u.id).single(),
    getShowcase(), libraryCategories(),
  ]);
  const { data: recent } = await db().from("mp_unlocks").select(`created_at, p:mp_prompts(${PROMPT_LIST_COLS})`).eq("user_id", u.id).order("created_at", { ascending: false }).limit(4);
  const all = hasLibrary(u); const total = cats.reduce((s, c) => s + c.n, 0);
  const first = (u.name || "").split(" ")[0];
  const goal = (me.data?.onboarding as { goal?: string } | null)?.goal;
  const vid = shows.find((s) => s.video_url);
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }));
  const hi = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const kpis: [typeof Sparkles, string, number, string, string][] = [
    [Sparkles, all ? "Prompts liberados" : "Prompts para liberar", total, all ? "/app/loja" : "/app/planos", "#ff6a1a"], [Layers, "Pegos na comunidade", unl.count ?? 0, "/app/meus-prompts?tab=comunidade", "#ffb13d"],
    [PenLine, "Criados por você", mine.count ?? 0, "/app/meus-prompts?tab=criados", "#b69cff"], [AudioLines, "Narrações geradas", narr.count ?? 0, "/app/narracao", "#22d3ee"],
  ];
  return <div className="flex flex-col gap-7">
    <section className="hero-card grid gap-6 lg:grid-cols-[1fr_auto] items-center">
      <div>
        <span className="eyebrow"><Wand2 size={13} /> {hi}{first ? `, ${first}` : ""}</span>
        <h1 style={{ fontSize: "clamp(30px,4.2vw,52px)", lineHeight: 1, letterSpacing: "-.045em", fontWeight: 620, margin: "12px 0 0" }}>O que vamos <span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>dirigir hoje?</span></h1>
        <p className="page-sub" style={{ fontSize: 15, maxWidth: 560 }}>{GOAL_LINE[goal ?? ""] ?? "Escolha um estilo, dê voz e cole no Claude."} Escolha um estilo, gere a narração e cole no Claude: o vídeo volta pronto.</p>
        <div className="flex flex-wrap gap-2" style={{ marginTop: 22 }}>
          <Link href="/app/loja" className="btn btn-primary"><Store size={16} /> Abrir o acervo</Link>
          <Link href="/app/narracao" className="btn btn-glass"><AudioLines size={16} /> Gerar narração</Link>
          <Link href="/app/criar" className="btn btn-ghost"><PenLine size={16} /> Criar prompt</Link>
        </div>
      </div>
      {vid && <Tilt max={12} style={{ borderRadius: 30 }} className="hidden lg:block"><div className="vphone" style={{ width: 200 }}><div className="scr"><video src={vid.video_url!} poster={vid.poster_url ?? undefined} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div></div></Tilt>}
    </section>

    <section className="grid gap-3 grid-cols-2 xl:grid-cols-4">
      {kpis.map(([I, l, v, h, c]) => <Link key={l} href={h} className="card kpi prompt-card spot-ring">
        <span className="k-ico" style={{ color: c }}><I size={18} /></span><strong><CountUp to={v} /></strong><small>{l}</small>
        <svg className="spark" width="70" height="28" viewBox="0 0 70 28"><path d={`M0 ${22 - (v % 5)} C 15 ${18 - (v % 3) * 3}, 25 24, 35 14 S 55 ${6 + (v % 4)}, 70 4`} fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" opacity=".8" /></svg>
      </Link>)}
    </section>

    {!u.eleven_key_hint && <section className="card card-pad flex flex-wrap items-center gap-4" style={{ borderColor: "color-mix(in srgb, #22d3ee 35%, var(--border))" }}>
      <span className="plan-icon" style={{ ["--plan-accent" as string]: "#22d3ee" }}><KeyRound size={20} /></span>
      <div style={{ flex: 1, minWidth: 220 }}><strong>Conecte sua chave do ElevenLabs</strong><p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>Para escolher vozes, ouvir prévias e gerar a narração dos seus vídeos aqui.</p></div>
      <ElevenTutorial /><Link href="/app/perfil" className="btn btn-glass btn-sm">Conectar agora</Link>
    </section>}

    <section>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 19, margin: 0 }}>Do JSON ao vídeo</h2><Link href="/boas-vindas?rever=1" className="muted" style={{ fontSize: 13 }}>Rever o tour →</Link></div>
      <div className="grid gap-3 md:grid-cols-3">
        {([[Store, "1 · Escolha o estilo", `${total} prompts no acervo e muitos na comunidade.`, "Cada estilo traz cenas com tempo, câmera, legenda palavra a palavra, trilha e efeitos. Um pagamento só libera todos.", "/app/loja", "Abrir o acervo", "#ff6a1a"],
          [AudioLines, "2 · Dê voz", "Narração pronta ou personalizada.", "Baixe o .mp3 quando o estilo tiver, gere no ElevenLabs com as falas já carregadas, ou baixe o roteiro .txt e grave com a sua voz.", "/app/narracao", "Abrir o estúdio", "#22d3ee"],
          [Braces, "3 · Cole no Claude", "O vídeo volta pronto.", "Mande o JSON (e o .mp3). O Claude escreve a animação em código, sincroniza a legenda e mixa tudo em -14 LUFS. MP4 vertical, pronto para postar.", "/app/meus-prompts", "Ver meus prompts", "#b69cff"],
        ] as const).map(([I, t, s, d, h, cta, c]) => <FlipCard key={t} className="step-card" style={{ ["--c" as string]: c }}
          front={<><span className="plan-icon" style={{ ["--plan-accent" as string]: c }}><I size={20} /></span><h3 style={{ margin: "auto 0 6px", fontSize: 20, letterSpacing: "-.02em" }}>{t}</h3><p className="muted" style={{ margin: 0, fontSize: 14 }}>{s}</p></>}
          back={<><Clapperboard size={18} style={{ color: c }} /><p style={{ margin: "14px 0 0", fontSize: 14, lineHeight: 1.6, color: "var(--fg2)" }}>{d}</p><Link href={h} className="btn btn-glass btn-sm" style={{ marginTop: "auto", alignSelf: "flex-start" }} onClick={undefined}>{cta} <ArrowRight size={14} /></Link></>} />)}
      </div>
    </section>

    {(recent?.length ?? 0) > 0 && <section>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 19, margin: 0 }}>Na sua coleção</h2><Link href="/app/meus-prompts" className="muted" style={{ fontSize: 14 }}>Ver todos →</Link></div>
      <div className="pgrid">{recent!.map((r) => { const p = r.p as unknown as PromptRow; return p && <PromptCard key={p.id} p={p} owned />; })}</div>
    </section>}
    <section>
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 19, margin: 0 }}>Destaques do acervo</h2><Link href="/app/loja" className="muted" style={{ fontSize: 14 }}>Ver o acervo →</Link></div>
      <div className="pgrid">{((featured.data ?? []) as PromptRow[]).map((p) => <PromptCard key={p.id} p={p} owned={all} />)}</div>
    </section>
    <section className="grid gap-3 md:grid-cols-2">
      <Link href="/app/comunidade" className="card card-pad prompt-card spot-ring flex items-center gap-4"><span className="plan-icon" style={{ ["--plan-accent" as string]: "#b69cff" }}><Users size={20} /></span><span style={{ flex: 1 }}><strong>Comunidade</strong><p className="muted" style={{ margin: "3px 0 0", fontSize: 13 }}>Pegue de graça, avalie e comente estilos de outros criadores.</p></span><ArrowRight size={16} /></Link>
      <Link href="/app/criar" className="card card-pad prompt-card spot-ring flex items-center gap-4"><span className="plan-icon" style={{ ["--plan-accent" as string]: "var(--accent)" }}><PenLine size={20} /></span><span style={{ flex: 1 }}><strong>Publicar o seu</strong><p className="muted" style={{ margin: "3px 0 0", fontSize: 13 }}>Seu JSON com narração pronta ou personalizada.</p></span><ArrowRight size={16} /></Link>
    </section>
  </div>;
}
