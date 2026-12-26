import Link from "next/link";
import { ArrowRight, AudioLines, Braces, Camera, Captions, Check, CheckCircle2, Clapperboard, Crown, Download, Eye, FileText, Film, Gauge, Layers, MessageSquareHeart, Mic, Music2, Palette, Play, Plus, Sparkles, Star, Users, Wand2, Zap } from "lucide-react";
import { Nav } from "@/components/landing/Nav";
import { HeroFan } from "@/components/landing/HeroFan";
import { Phone } from "@/components/landing/Phone";
import { StickySteps } from "@/components/landing/StickySteps";
import { JsonLive } from "@/components/landing/JsonLive";
import { Cover } from "@/components/ui/Cover";
import { Reveal } from "@/components/ui/Reveal";
import { LogoMark } from "@/components/ui/Logo";
import { ElevenTutorial } from "@/components/ElevenTutorial";
import { DepthBackground } from "@/components/fx/DepthBackground";
import { Intro } from "@/components/fx/Intro";
import { FlipCard } from "@/components/fx/FlipCard";
import { CountUp } from "@/components/fx/CountUp";
import { Tilt } from "@/components/fx/Tilt";
import { currentUser } from "@/lib/auth";
import { previewOf } from "@/lib/previews";
import { getPlans, getShowcase, getSite, libraryCategories, PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { db } from "@/lib/db";
import { brlNum } from "@/lib/format";

export const dynamic = "force-dynamic";

const FALLBACK = [
  { title: "Burger artesanal", style: "Explodido de ingredientes", video_url: "/showcase/v_burger.mp4", poster_url: "/showcase/v_burger.jpg" },
  { title: "Juros compostos", style: "Infográfico neon", video_url: "/showcase/v_neon.mp4", poster_url: "/showcase/v_neon.jpg" },
  { title: "Time de robôs", style: "Cards 3D que viram", video_url: "/showcase/v_robo.mp4", poster_url: "/showcase/v_robo.jpg" },
  { title: "Cardápio dark", style: "Menu premium cinético", video_url: "/showcase/v_bk2.mp4", poster_url: "/showcase/v_bk2.jpg" },
  { title: "App de tecnologia", style: "Interface flutuante", video_url: "/showcase/v_tech.mp4", poster_url: "/showcase/v_tech.jpg" },
  { title: "terra.", style: "Identidade de marca", video_url: "/showcase/v_brand.mp4", poster_url: "/showcase/v_brand.jpg" },
];

const AD_VIDEO = { src: "/showcase/v_eu-nao-existo.mp4", poster: "/showcase/v_eu-nao-existo.jpg", title: "Eu não existo", style: "Personagem que troca de mundo" };

const AD_JSON = `{
  "maquina_de_prompts": { "estilo": "Personagem que troca de mundo" },
  "formato": { "tela": "1080x1920", "fps": 30, "duracao_s": 41 },
  "personagem": { "traco": "contorno grosso", "boca": "segue a voz" },
  "cenas": [
    { "n": 1, "funcao": "gancho", "cenario": "cidade",
      "fala": "Eu não existo.", "camera": "aproxima 12%",
      "som": "chuva + estalo" },
    { "n": 2, "funcao": "queda", "cenario": "vazio",
      "camera": "cai junto", "som": "vento" },
    { "n": 3, "funcao": "prova", "cenario": "deserto",
      "camera": "chicote", "som": "impacto grave" },
    { "n": 4, "funcao": "explica", "cenario": "maquina",
      "camera": "entra no portal", "som": "engrenagem" }
  ],
  "legendas": { "por_vez": 2, "cor": "#ff7a1a" },
  "mixagem": { "volume": -14 }
}`;

const JSON_TEXT = `{
  "maquina_de_prompts": { "id": "MQ-201", "estilo": "Explodido de Ingredientes" },
  "formato": { "resolucao": "1080x1920", "fps": 30, "duracao_s": 21 },
  "direcao_de_arte": {
    "paleta": { "fundo": "#0b0806", "heroi": "#ff7a1a", "texto": "#fff4e6" },
    "tipografia": "Anton para impacto, Inter para apoio"
  },
  "cenas": [
    { "n": 1, "inicio_s": 0, "fim_s": 2.8, "funcao": "gancho",
      "visual": "Hambúrguer gira e as camadas se separam no ar",
      "camera": "dolly-in 8% com easing expo", "sfx": "whoosh -12 dB" },
    { "n": 2, "inicio_s": 2.8, "fim_s": 6.1, "funcao": "sensorial",
      "visual": "Vapor com canal alfa sobe da carne, macro com foco raso" }
  ],
  "legendas": { "modo": "caixa", "palavras_por_vez": 2, "destaque": "#ff7a1a" },
  "narracao": { "modo": "pronta", "voz": "carioca animada", "estabilidade": 0.4 },
  "mixagem": { "loudness": -14, "ducking_trilha_db": -9 }
}`;

const PLAN_ACCENT: Record<number, string> = { 0: "#22d3ee", 1: "#ff6a1a", 2: "#b69cff" };

function Words({ text, delay = 0, className = "" }: { text: string; delay?: number; className?: string }) {
  return <>{text.split(" ").map((w, i) => <span key={i}><span className="w"><span className={className} style={{ animationDelay: `${delay + i * .07}s` }}>{w}</span></span>{" "}</span>)}</>;
}

export default async function Home() {
  const [user, plans, site, showcase, cats, library] = await Promise.all([
    currentUser(), getPlans(), getSite(), getShowcase(), libraryCategories(),
    db().from("mp_prompts").select(PROMPT_LIST_COLS).eq("is_library", true).eq("status", "active").order("number").limit(240).then((r) => (r.data ?? []) as PromptRow[]),
  ]);
  const total = cats.reduce((s, c) => s + c.n, 0) || 200;
  const real = showcase.filter((s) => s.video_url);
  const base = (real.length >= 3 ? real : FALLBACK).map((s) => ({ src: s.video_url!, poster: s.poster_url, title: s.title, style: s.style }));
  const vids = [AD_VIDEO, ...base.filter((v) => v.src !== AD_VIDEO.src)];
  const hero = [base[1] ?? base[0], base[0], base[2] ?? base[0]];
  const planHref = (slug: string) => user ? `/app/planos?plano=${slug}` : `/cadastro?plano=${slug}`;
  // Amostra espalhada pelo acervo, para a landing mostrar todas as categorias e não só as primeiras.
  const step = Math.max(1, Math.floor(library.length / 40));
  const featured = library.filter((_, i) => i % step === 0).slice(0, 40);
  const rowA = featured.slice(0, 20), rowB = featured.slice(20, 40);
  const price = brlNum(plans[0]?.price_cents ?? 2900);
  const solo = plans.length < 2;

  return <main style={{ position: "relative", overflowX: "clip" }}>
    <Intro kind="landing" />
    <DepthBackground variant="landing" />
    <div className="noise" />
    <Nav logged={!!user} />

    {/* HERO */}
    <section className="l-hero">
      <div className="container-x" style={{ position: "relative", zIndex: 1 }}>
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            {site.announcement && <Reveal><a href="#exemplos" className="chip chip-accent spot-ring"><Sparkles size={13} /> {site.announcement} <ArrowRight size={13} /></a></Reveal>}
            <h1 className="l-title" style={{ marginTop: 26 }}>
              <Words text={site.heroTitle} delay={.9} /><br />
              <Words text={site.heroAccent} delay={1.2} className="serif grad-text" />
            </h1>
            <Reveal delay={500}><p className="section-sub" style={{ fontSize: "clamp(16px,1.4vw,19px)", maxWidth: 560 }}>{site.heroSub}</p></Reveal>
            <Reveal delay={600}><div className="flex flex-wrap gap-3" style={{ marginTop: 30 }}>
              <a href="#precos" className="btn btn-primary" style={{ minHeight: 54, padding: "0 28px", fontSize: 15 }}>Quero meu acervo <ArrowRight size={17} /></a>
              <a href="#exemplos" className="btn btn-glass" style={{ minHeight: 54, padding: "0 22px", fontSize: 15 }}><Play size={15} /> Ver vídeos reais</a>
            </div></Reveal>
            <Reveal delay={700}><div className="flex flex-wrap gap-x-6 gap-y-2" style={{ marginTop: 30, color: "var(--fg2)", fontSize: 14 }}>
              {["Sem editar nada", "JSON pronto para o Claude", "Pagamento único · Cartão ou PIX"].map((t) => <span key={t} className="flex items-center gap-2"><CheckCircle2 size={15} style={{ color: "var(--accent2)" }} />{t}</span>)}
            </div></Reveal>
          </div>
          <div style={{ marginInline: "auto", width: "100%", maxWidth: 620 }}>
            <HeroFan videos={hero} />
          </div>
        </div>
        <Reveal delay={200}><div className="l-metrics" style={{ marginTop: 40 }}>
          <div><strong><CountUp to={total} /></strong><span className="muted" style={{ fontSize: 13 }}>estilos de vídeo no acervo</span></div>
          <div><strong><CountUp to={cats.length || 20} /></strong><span className="muted" style={{ fontSize: 13 }}>categorias, do cardápio ao trailer</span></div>
          <div><strong>1080×1920</strong><span className="muted" style={{ fontSize: 13 }}>vertical, pronto para Reels e TikTok</span></div>
          <div><strong>R$ {price}</strong><span className="muted" style={{ fontSize: 13 }}>uma vez só, com tudo liberado</span></div>
        </div></Reveal>
      </div>
    </section>


    {/* O ANÚNCIO FOI FEITO COM UM JSON */}
    <section id="anuncio" className="section" style={{ paddingTop: 30 }}>
      <div className="container-x">
        <div className="l-ad card glow-border">
          <div className="aurora" style={{ opacity: .45 }} />
          <div className="l-ad-video"><Phone src={AD_VIDEO.src} poster={AD_VIDEO.poster} eager /></div>
          <div className="l-ad-copy">
            <Reveal><span className="eyebrow"><Clapperboard size={14} /> Bastidores</span></Reveal>
            <Reveal delay={60}><h2 className="section-title" style={{ marginTop: 14 }}>Viu o boneco que diz<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>&ldquo;eu não existo&rdquo;?</span></h2></Reveal>
            <Reveal delay={120}><p className="section-sub" style={{ fontSize: 16 }}>Ninguém filmou nem editou. Cada cenário, câmera, legenda e efeito sonoro estava escrito num JSON como este. Trocar <span className="mono" style={{ color: "var(--accent2)" }}>&quot;cidade&quot;</span> por <span className="mono" style={{ color: "var(--accent2)" }}>&quot;deserto&quot;</span> muda o mundo inteiro.</p></Reveal>
            <Reveal delay={160}><div className="l-ad-json"><JsonLive text={AD_JSON} speed={7} /></div></Reveal>
            <Reveal delay={200}><div className="flex flex-wrap gap-3" style={{ marginTop: 22 }}>
              <a href="#precos" className="btn btn-primary" style={{ minHeight: 50, padding: "0 24px" }}>Quero fazer vídeos assim <ArrowRight size={16} /></a>
            </div></Reveal>
          </div>
        </div>
      </div>
    </section>

    {/* VÍDEOS REAIS */}
    <section id="exemplos" className="section" style={{ paddingTop: 40 }}>
      <div className="container-x">
        <Reveal><span className="eyebrow"><Film size={14} /> Vídeos reais</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Nenhum desses vídeos<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>passou por um editor.</span></h2></Reveal>
        <Reveal delay={120}><p className="section-sub">Cada um saiu de um JSON do acervo: cenas desenhadas em código, narração com emoção, legenda palavra a palavra, trilha e efeitos mixados. Toque no som para ouvir.</p></Reveal>
      </div>
      <div className="marquee-mask" style={{ marginTop: 46, paddingBlock: 14 }}>
        <div className="l-strip">
          {[...vids, ...vids].map((v, i) => <div key={i} className="reel">
            <Phone src={v.src} poster={v.poster} />
            <div style={{ marginTop: 12, paddingInline: 4 }}><strong style={{ fontSize: 14.5 }}>{v.title}</strong><div className="muted" style={{ fontSize: 12.5 }}>{v.style}</div></div>
          </div>)}
        </div>
      </div>
    </section>

    {/* COMO FUNCIONA */}
    <section id="como-funciona" className="section">
      <div className="container-x">
        <Reveal><span className="eyebrow"><Wand2 size={14} /> Como funciona</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Você dirige.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>O Claude executa.</span></h2></Reveal>
        <div style={{ marginTop: 50 }}>
          <StickySteps steps={[
            { tag: "01 · ESCOLHA", title: "Escolha um molde do acervo", text: "Cada estilo é um vídeo completo, já roteirizado: cenas, câmera, legenda, trilha e efeitos. Um pagamento só libera todos.", stage: <div className="grid grid-cols-3 gap-3" style={{ padding: 22, height: "100%", alignContent: "center" }}>{featured.filter((_, i) => i % 6 === 1).slice(0, 3).map((p) => { const m = previewOf(p); return <Cover key={p.id} palette={p.palette} title={p.title} number={p.number} category={p.category} poster={m.poster} video={m.video} small clean={!!m.video} />; })}</div> },
            { tag: "02 · VOZ", title: "Narração pronta ou do seu jeito", text: "Pegue o .mp3 que já vem com o molde, gere no ElevenLabs com as falas carregadas escolhendo a voz, ou baixe o roteiro .txt com pausas e personagem e grave você mesmo.", stage: <div style={{ padding: 28, display: "grid", gap: 16 }}>
              <div className="flex items-center gap-3"><span className="plan-icon" style={{ ["--plan-accent" as string]: "#22d3ee" }}><AudioLines size={18} /></span><div><strong>Carioca animada</strong><div className="muted" style={{ fontSize: 12.5 }}>eleven v4 · estabilidade 0,4</div></div></div>
              <div className="wave">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 12) * .08}s`, height: `${30 + Math.abs(Math.sin(i * .7)) * 70}%` }} />)}</div>
              {["[excited] Você nunca viu um lanche por dentro assim.", "[pause] Pão brioche selado na manteiga.", "Peça agora, chega quentinho."].map((f, i) => <div key={i} className="card" style={{ padding: "10px 14px", fontSize: 13.5, color: "var(--fg2)" }}><span className="mono" style={{ color: "var(--accent2)", marginRight: 8 }}>0{i + 1}</span>{f}</div>)}
            </div> },
            { tag: "03 · CLAUDE", title: "Cole o JSON no Claude", text: "Mande o JSON (e o .mp3, se tiver). O Claude pergunta só o que falta sobre a sua marca e escreve a animação inteira em código.", stage: <div style={{ padding: 24, height: "100%", overflow: "hidden" }}><JsonLive text={JSON_TEXT} speed={6} /></div> },
            { tag: "04 · POSTE", title: "Receba o MP4 e poste", text: "Vídeo vertical em 1080×1920, legenda sincronizada com a voz, volume no padrão das redes. É só baixar e publicar.", stage: <div style={{ display: "grid", placeItems: "center", height: "100%", padding: 24 }}><Phone src={vids[3]?.src ?? vids[0].src} poster={vids[3]?.poster} style={{ width: 230 }} /></div> },
          ]} />
        </div>
      </div>
    </section>

    {/* NARRAÇÃO: FLIP CARDS */}
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container-x">
        <Reveal><span className="eyebrow"><Mic size={14} /> Narração</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Dois jeitos de dar voz.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>Passe o mouse para ver.</span></h2></Reveal>
        <div className="l-mode" style={{ marginTop: 44 }}>
          {([
            ["#34d399", Download, "Narração pronta", "Baixe e use.", "O molde já vem com o .mp3 gravado com voz profissional, no tempo exato de cada cena. Você baixa o áudio junto com o JSON e manda os dois para o Claude.", ["Áudio .mp3 incluso", "Sincronia pronta com as cenas", "Zero configuração"]],
            ["#22d3ee", FileText, "Narração personalizada", "Sua marca, sua voz.", "Gere no estúdio com a sua chave do ElevenLabs, ouvindo a prévia de cada voz, ou baixe o roteiro .txt com personagem, tom e pausas e grave do seu jeito. Depois atualize as falas no prompt.", ["Falas carregadas do molde", "Escolha de voz com prévia", "Roteiro .txt para gravar"]],
          ] as const).map(([c, I, t, s, d, list]) => <Reveal key={t}><FlipCard className="step-card l-flip" style={{ ["--c" as string]: c }}
            front={<><span className="plan-icon" style={{ ["--plan-accent" as string]: c }}><I size={20} /></span><h3 style={{ margin: "auto 0 6px", fontSize: 28, letterSpacing: "-.03em" }}>{t}</h3><p className="muted" style={{ margin: 0, fontSize: 15 }}>{s}</p><span className="flip-hint"><Eye size={12} /> ver detalhes</span></>}
            back={<><p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--fg2)" }}>{d}</p><ul className="plan-features" style={{ marginTop: "auto" }}>{list.map((l) => <li key={l}><Check size={15} />{l}</li>)}</ul></>} /></Reveal>)}
        </div>
      </div>
    </section>

    {/* DENTRO DO JSON */}
    <section className="section">
      <div className="container-x">
        <Reveal><span className="eyebrow"><Braces size={14} /> Dentro de cada JSON</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Não é um prompt.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>É um roteiro de direção completo.</span></h2></Reveal>
        <div className="grid gap-4 md:grid-cols-3" style={{ marginTop: 46 }}>
          {[
            [Clapperboard, "Cenas com tempo exato", "Gancho, desenvolvimento, virada e CTA, cada um com início e fim em segundos."],
            [Palette, "Direção de arte", "Paleta com o papel de cada cor, tipografia, texturas, luz e camadas de profundidade."],
            [Camera, "Câmera e motion", "Dolly, parallax, impacto nos cortes, easing certo. Nada linear, nada de template."],
            [Captions, "Legenda palavra a palavra", "Caixa de destaque, 1 a 3 palavras por vez, área segura do Reels respeitada."],
            [Music2, "Trilha por seções", "Plano de composição com a duração de cada cena e espaço para a voz."],
            [Gauge, "Mixagem e controle de qualidade", "Ducking, efeitos no volume certo, -14 LUFS e checklist antes de entregar."],
          ].map(([Icon, t, d], i) => { const I = Icon as typeof Palette; return <Reveal key={i} delay={(i % 3) * 70}><Tilt max={6} className="card card-pad spot-card" style={{ height: "100%" }}>
            <I size={20} style={{ color: "var(--accent2)" }} /><h3 style={{ fontSize: 18, margin: "16px 0 8px" }}>{t as string}</h3>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.65, margin: 0 }}>{d as string}</p>
          </Tilt></Reveal>; })}
        </div>
      </div>
    </section>

    {/* ACERVO */}
    <section id="acervo" className="section" style={{ paddingTop: 40 }}>
      <div className="container-x">
        <Reveal><span className="eyebrow"><Layers size={14} /> O acervo</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">{total} estilos. {cats.length || 20} categorias.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>Nenhum vídeo igual ao outro.</span></h2></Reveal>
        <Reveal delay={120}><div className="flex flex-wrap gap-2" style={{ marginTop: 28 }}>{cats.map((c) => <span key={c.category} className="chip">{c.category} <span className="muted">· {c.n}</span></span>)}</div></Reveal>
      </div>
      <div style={{ marginTop: 46, display: "grid", gap: 16 }}>
        {[rowA, rowB].map((row, k) => <div key={k} className="marquee-mask"><div className={`marquee${k ? " marquee-rev" : ""}`} style={{ animationDuration: "90s" }}>
          {[...row, ...row].map((p, i) => <div key={i} style={{ width: 200, flexShrink: 0 }}><Cover palette={p.palette} title={p.title} number={p.number} category={p.category} poster={previewOf(p).poster} small clean={!!previewOf(p).video} />{previewOf(p).video && <div style={{ padding: "10px 4px 0" }}><strong style={{ display: "block", fontSize: 14 }}>{p.title}</strong><small className="muted">{p.category}</small></div>}</div>)}
        </div></div>)}
      </div>
    </section>

    {/* ELEVENLABS + COMUNIDADE */}
    <section className="section" style={{ paddingTop: 60 }}>
      <div className="container-x grid gap-5 lg:grid-cols-2">
        <Reveal className="card card-pad spot-card" style={{ padding: 34 }}>
          <span className="chip" style={{ color: "#67e8f9" }}><AudioLines size={13} /> ElevenLabs integrado</span>
          <h3 className="section-title" style={{ fontSize: "clamp(28px,3.2vw,40px)" }}>Escolha a voz. Ouça a prévia. <span className="serif" style={{ fontStyle: "italic", color: "#67e8f9" }}>Gere a narração.</span></h3>
          <p className="section-sub" style={{ fontSize: 16 }}>Conecte sua chave do ElevenLabs no perfil. O estúdio puxa as falas de qualquer prompt seu, do acervo ou da comunidade. Você ajusta o texto, escolhe a voz e salva o .mp3 direto no prompt.</p>
          <div style={{ marginTop: 24 }}><ElevenTutorial /></div>
        </Reveal>
        <Reveal className="card card-pad spot-card" style={{ padding: 34 }} delay={100}>
          <span className="chip chip-violet"><Users size={13} /> Comunidade</span>
          <h3 className="section-title" style={{ fontSize: "clamp(28px,3.2vw,40px)" }}>Publique seus moldes e <span className="serif" style={{ fontStyle: "italic", color: "var(--violet-light)" }}>pegue os de outros criadores.</span></h3>
          <p className="section-sub" style={{ fontSize: 16 }}>Crie seus próprios JSONs, marque se a narração vem pronta (com o .mp3) ou é personalizada, e publique. Oculte ou mostre com um clique. Avalie, comente e leve para a sua coleção o que funciona.</p>
          <div className="flex flex-wrap gap-2" style={{ marginTop: 24 }}>
            <span className="chip"><Star size={13} style={{ color: "var(--accent2)" }} /> Avaliações</span>
            <span className="chip"><MessageSquareHeart size={13} /> Comentários</span>
            <span className="chip"><Download size={13} /> JSON + .mp3</span>
            <span className="chip"><Plus size={13} /> Pegar para minha coleção</span>
          </div>
        </Reveal>
      </div>
    </section>

    {/* PREÇOS */}
    <section id="precos" className="section">
      <div className="container-x" style={{ position: "relative" }}>
        <div style={{ textAlign: "center" }}>
          <Reveal><span className="eyebrow"><Zap size={14} /> Preços</span></Reveal>
          <Reveal delay={60}><h2 className="section-title">Pague uma vez.<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>Use para sempre.</span></h2></Reveal>
          <Reveal delay={120}><p className="section-sub" style={{ marginInline: "auto" }}>Um preço só, com todos os prompts e a comunidade liberados. Sem assinatura e sem limite de uso. Cartão ou PIX.</p></Reveal>
        </div>
        <div className={solo ? "grid gap-5" : "grid gap-5 md:grid-cols-3"} style={{ marginTop: 56, alignItems: "stretch", ...(solo ? { maxWidth: 480, marginInline: "auto" } : {}) }}>
          {plans.map((p, i) => <Reveal key={p.id} delay={i * 90} style={{ height: "100%" }}>
            <article className={`price-card${p.featured ? " feat" : ""}`} style={{ ["--plan-accent" as string]: solo ? "#ff6a1a" : PLAN_ACCENT[i] ?? "#ff6a1a", height: "100%" }}>
              <div>
                {p.badge && <span className="plan-flag">{p.badge}</span>}
                <div className="flex items-center gap-3"><span className="plan-icon">{i === 2 ? <Crown size={21} /> : i === 1 ? <Sparkles size={21} /> : <Zap size={21} />}</span><h3 style={{ fontSize: 22, margin: 0 }}>{p.name}</h3></div>
                <div className="plan-price"><span>R$</span><strong>{brlNum(p.price_cents)}</strong><span style={{ fontSize: 13, color: "var(--muted)" }}>pagamento único</span></div>
                <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--fg2)" }}><strong style={{ color: "var(--white)" }}>Todos os {total} moldes</strong> do acervo</p>
                <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "14px 0 0" }}>{p.description}</p>
                <ul className="plan-features">{p.features.map((f) => <li key={f}><Check size={15} />{f}</li>)}</ul>
                <Link href={planHref(p.slug)} className={`btn ${p.featured ? "btn-primary" : "btn-glass"}`} style={{ marginTop: "auto", minHeight: 50 }}>Liberar todos os prompts <ArrowRight size={16} /></Link>
              </div>
            </article>
          </Reveal>)}
        </div>
        <p className="muted" style={{ textAlign: "center", fontSize: 13, marginTop: 22 }}>Pagamento seguro · PIX com QR Code na hora ou cartão de crédito</p>
      </div>
    </section>

    {/* FAQ */}
    <section id="faq" className="section" style={{ paddingTop: 40 }}>
      <div className="container-x grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div><span className="eyebrow">Dúvidas</span><h2 className="section-title">Perguntas frequentes</h2></div>
        <div className="faq">
          {[
            ["Preciso saber programar ou editar vídeo?", "Não. Você copia o JSON e cola no Claude. Ele escreve todo o código da animação, usa a narração, mixa e entrega o MP4. Se o seu Claude não puder renderizar, ele entrega o projeto e o comando pronto para gerar o vídeo no seu computador."],
            ["Funciona em qual Claude?", "No Claude com execução de código (claude.ai com ferramentas de código ou Claude Code). O JSON descreve um pipeline padrão: HTML desenhado quadro a quadro, Playwright para capturar e FFmpeg para juntar o áudio."],
            ["Qual a diferença entre narração pronta e personalizada?", "Na pronta, o molde já vem com o .mp3 gravado: você baixa e manda junto com o JSON. Na personalizada, você gera a voz no nosso estúdio com a sua chave do ElevenLabs, ou baixa o roteiro .txt com personagem, tom e pausas e grava do seu jeito."],
            ["Posso trocar as falas pelas da minha marca?", "Pode. No estúdio de narração você escolhe qualquer prompt seu, edita as falas e salva no próprio prompt. Se gravou por fora, também dá para atualizar as falas e subir o seu .mp3."],
            ["Os moldes são meus para sempre?", "Sim. Você paga uma vez e todos os moldes do acervo ficam liberados na sua conta para copiar e baixar quando quiser. Não tem mensalidade nem limite."],
            ["Posso usar nos vídeos dos meus clientes?", "Pode. Os JSONs são roteiros de direção: o vídeo final é seu. Só não revenda os JSONs em si."],
            ["Como funciona a comunidade?", "Ela vem junto no acesso total, sem custo extra. Você publica seus JSONs, marcando se a narração vem pronta ou é personalizada. Quem gostar pega para a coleção, baixa o JSON e o .mp3, avalia e comenta."],
            ["Quais formas de pagamento?", "PIX, com QR Code e copia e cola na própria página, e cartão de crédito, em uma página segura de pagamento. Assim que o pagamento é confirmado, todos os prompts são liberados na sua conta."],
          ].map(([q, a]) => <details key={q}><summary>{q}<Plus size={20} /></summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>

    {/* CTA FINAL */}
    <section className="section" style={{ paddingTop: 20 }}>
      <div className="container-x">
        <Reveal className="card glow-border" style={{ padding: "clamp(36px,6vw,72px)", overflow: "hidden" }}>
          <div className="aurora" style={{ opacity: .6 }} />
          <div className="grid items-center gap-10 md:grid-cols-[1.3fr_.7fr]" style={{ position: "relative" }}>
            <div>
              <h2 className="section-title" style={{ fontSize: "clamp(36px,5.2vw,68px)", marginTop: 0 }}>Seu próximo vídeo<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>começa com um JSON.</span></h2>
              <p className="section-sub">Pague R$ {price} uma vez, libere todos os moldes e cole no Claude hoje mesmo.</p>
              <div className="flex flex-wrap gap-3" style={{ marginTop: 30 }}>
                <a href="#precos" className="btn btn-primary" style={{ minHeight: 52, padding: "0 28px" }}>Quero acesso total <ArrowRight size={17} /></a>
                <Link href={user ? "/app" : "/cadastro"} className="btn btn-glass" style={{ minHeight: 52, padding: "0 24px" }}>{user ? "Abrir meu painel" : "Criar conta grátis"}</Link>
              </div>
            </div>
            <div className="hide-sm" style={{ justifySelf: "center", width: 220, transform: "rotate(6deg)" }}><Phone src={vids[2]?.src ?? vids[0].src} poster={vids[2]?.poster} /></div>
          </div>
        </Reveal>
      </div>
    </section>

    <footer style={{ borderTop: "1px solid var(--border)", padding: "34px 0 44px", position: "relative" }}>
      <div className="container-x flex flex-wrap items-center justify-between gap-4" style={{ fontSize: 13, color: "var(--muted)" }}>
        <span className="flex items-center gap-2"><LogoMark size={24} /> Máquina de Prompts · {new Date().getFullYear()}</span>
        <span className="flex gap-5"><Link href="/entrar">Entrar</Link><Link href="/cadastro">Criar conta</Link>{site.supportEmail && <a href={`mailto:${site.supportEmail}`}>Suporte</a>}{site.whatsapp && <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>}</span>
      </div>
    </footer>
  </main>;
}
