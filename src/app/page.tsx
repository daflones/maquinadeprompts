import Link from "next/link";
import { ArrowRight, AudioLines, Braces, Camera, Captions, Check, CheckCircle2, Clapperboard, Crown, Film, Gauge, Layers, MessageSquareHeart, Music2, Palette, Play, Plus, Sparkles, Star, Users, Wand2, Zap } from "lucide-react";
import { Nav } from "@/components/landing/Nav";
import { VideoDemo } from "@/components/demos/VideoDemo";
import { DEMOS, type DemoKind } from "@/components/demos/list";
import { Cover } from "@/components/ui/Cover";
import { Reveal } from "@/components/ui/Reveal";
import { LogoMark } from "@/components/ui/Logo";
import { ElevenTutorial } from "@/components/ElevenTutorial";
import { currentUser } from "@/lib/auth";
import { getPlans, getShowcase, getSite, libraryCategories, PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { db } from "@/lib/db";
import { brlNum } from "@/lib/format";

export const dynamic = "force-dynamic";

const SNIPPET = `{
  "maquina_de_prompts": { "id": "MQ-023", "estilo": "Explodido de Ingredientes" },
  "formato": { "resolucao": "1080x1920", "fps": 30, "loudness": "-14 LUFS" },
  "cenas": [
    { "n": 1, "inicio_s": 0, "fim_s": 2.9, "funcao": "gancho",
      "fala": "[excited] Você nunca viu um lanche por dentro assim",
      "visual": "Produto herói já em movimento no 1º quadro...",
      "sfx": [{ "som": "sizzle_close", "volume_db": -10 }] },
    { "n": 3, "funcao": "montagem",
      "visual": "Camadas se separam em explosão controlada..." }
  ],
  "narracao": { "voice_settings": { "stability": 0.4 } },
  "trilha": { "bpm": 96, "composition_plan": { ... } }
}`;

const PLAN_ACCENT: Record<number, string> = { 0: "#22d3ee", 1: "#ff6a1a", 2: "#b69cff" };

export default async function Home() {
  const [user, plans, site, showcase, cats, featured] = await Promise.all([
    currentUser(), getPlans(), getSite(), getShowcase(), libraryCategories(),
    db().from("mp_prompts").select(PROMPT_LIST_COLS).eq("is_library", true).eq("status", "active").order("number").limit(40).then((r) => (r.data ?? []) as PromptRow[]),
  ]);
  const total = cats.reduce((s, c) => s + c.n, 0) || 200;
  const shows = showcase.length ? showcase : DEMOS.map((d, i) => ({ id: String(i), title: d.title, style: d.style, demo: d.kind, video_url: null, poster_url: null, prompt_slug: null, sort: i, active: true }));
  const planHref = (slug: string) => user ? `/app/planos?plano=${slug}` : `/cadastro?plano=${slug}`;
  const rowA = featured.slice(0, 20), rowB = featured.slice(20, 40);

  return <main style={{ position: "relative", overflowX: "clip" }}>
    <div className="noise" />
    <Nav logged={!!user} />

    {/* HERO */}
    <section style={{ position: "relative", paddingTop: "clamp(40px,7vw,90px)", paddingBottom: 40 }}>
      <div className="aurora" /><div className="grid-bg" />
      <div className="container-x" style={{ position: "relative", zIndex: 1 }}>
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            {site.announcement && <Reveal><a href="#acervo" className="chip chip-accent"><Sparkles size={13} /> {site.announcement} <ArrowRight size={13} /></a></Reveal>}
            <Reveal delay={80}><h1 className="hero-title" style={{ marginTop: 26 }}>{site.heroTitle}<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>{site.heroAccent}</span></h1></Reveal>
            <Reveal delay={160}><p className="section-sub" style={{ fontSize: "clamp(17px,1.5vw,20px)" }}>{site.heroSub}</p></Reveal>
            <Reveal delay={240}><div className="flex flex-wrap gap-3" style={{ marginTop: 32 }}>
              <a href="#precos" className="btn btn-primary" style={{ minHeight: 52, padding: "0 26px", fontSize: 15 }}>Quero meu acervo <ArrowRight size={17} /></a>
              <a href="#exemplos" className="btn btn-glass" style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}><Play size={15} /> Ver exemplos</a>
            </div></Reveal>
            <Reveal delay={320}><div className="flex flex-wrap gap-x-6 gap-y-2" style={{ marginTop: 34, color: "var(--fg2)", fontSize: 14 }}>
              {[`${total} estilos de vídeo`, "JSON pronto para o Claude", "Narração com ElevenLabs", "A partir de R$ " + brlNum(plans[0]?.price_cents ?? 1000)].map((t) => <span key={t} className="flex items-center gap-2"><CheckCircle2 size={15} style={{ color: "var(--accent2)" }} />{t}</span>)}
            </div></Reveal>
          </div>
          <div className="relative hidden sm:block" style={{ height: 620 }}>
            <VideoDemo kind="noir" style={{ position: "absolute", width: 230, left: "2%", top: 70, transform: "rotate(-8deg)", opacity: .9 }} />
            <VideoDemo kind="foodhero" style={{ position: "absolute", width: 270, left: "50%", top: 0, translate: "-50% 0", zIndex: 2 }} className="glow-border" />
            <VideoDemo kind="kinetic" style={{ position: "absolute", width: 230, right: "2%", top: 90, transform: "rotate(8deg)", opacity: .9 }} />
            <div className="card" style={{ position: "absolute", left: "-4%", bottom: 10, zIndex: 3, padding: "14px 16px", width: 250, fontSize: 12 }}>
              <div className="flex items-center gap-2" style={{ color: "var(--accent2)", fontWeight: 600 }}><Braces size={14} /> estilo.json</div>
              <pre className="mono" style={{ margin: "8px 0 0", color: "var(--fg2)", fontSize: 11, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{`"camera": "dolly + parallax",\n"legendas": "palavra a palavra",\n"voz": "[whispers] ..."`}</pre>
            </div>
            <div className="card" style={{ position: "absolute", right: "-2%", bottom: 40, zIndex: 3, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
              <span style={{ width: 32, height: 32, borderRadius: 10, display: "grid", placeItems: "center", background: "color-mix(in srgb, var(--ok) 18%, transparent)", color: "var(--ok)" }}><AudioLines size={16} /></span>
              <div><strong style={{ display: "block" }}>narracao.mp3</strong><span className="muted" style={{ fontSize: 12 }}>voz com emoção · pronta</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* FAIXA DE ESTILOS */}
    <section style={{ padding: "30px 0 10px", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", background: "rgba(255,255,255,.015)" }}>
      <div className="marquee-mask"><div className="marquee" style={{ animationDuration: "60s" }}>
        {[...cats, ...cats].map((c, i) => <span key={i} className="serif" style={{ fontSize: 30, color: i % 2 ? "var(--fg2)" : "var(--white)", whiteSpace: "nowrap", padding: "0 18px", display: "inline-flex", alignItems: "center", gap: 28 }}>{c.category}<Sparkles size={16} style={{ color: "var(--accent)" }} /></span>)}
      </div></div>
    </section>

    {/* EXEMPLOS */}
    <section id="exemplos" className="section">
      <div className="container-x">
        <Reveal><span className="eyebrow"><Film size={14} /> Exemplos</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Cada estilo, um mundo.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>Tudo feito em código.</span></h2></Reveal>
        <Reveal delay={120}><p className="section-sub">Estes vídeos estão rodando ao vivo, aqui mesmo, desenhados quadro a quadro: é exatamente o tipo de motion design que o Claude produz a partir de um JSON do acervo. Cenários, legendas, ritmo, câmera: tudo descrito em detalhe.</p></Reveal>
        <div className="grid gap-6" style={{ marginTop: 50, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 210px), 1fr))" }}>
          {shows.map((s, i) => <Reveal key={s.id} delay={(i % 5) * 70}>
            <VideoDemo kind={(s.demo as DemoKind) ?? null} videoUrl={s.video_url} poster={s.poster_url} />
            <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <div><strong style={{ fontSize: 15 }}>{s.title}</strong><div className="muted" style={{ fontSize: 13 }}>{s.style}</div></div>
              <span className="chip" style={{ fontSize: 11 }}><Play size={11} /> ao vivo</span>
            </div>
          </Reveal>)}
        </div>
      </div>
    </section>

    {/* COMO FUNCIONA */}
    <section id="como-funciona" className="section" style={{ background: "linear-gradient(180deg, transparent, rgba(255,106,26,.04), transparent)" }}>
      <div className="container-x">
        <Reveal><span className="eyebrow"><Wand2 size={14} /> Como funciona</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Do JSON ao MP4<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>em 4 passos.</span></h2></Reveal>
        <div className="grid gap-4 md:grid-cols-4" style={{ marginTop: 56 }}>
          {[
            [Layers, "Escolha o estilo", "Navegue pelo acervo e libere os estilos que combinam com você ou com seus clientes."],
            [AudioLines, "Gere a narração (opcional)", "Conecte sua chave do ElevenLabs, escolha a voz ouvindo a prévia e baixe o .mp3 com o tempo de cada palavra."],
            [Braces, "Cole no Claude", "Copie o JSON (e envie o .mp3, se gerou) para o Claude. Ele pergunta só o que falta sobre a sua marca."],
            [Clapperboard, "Receba o vídeo", "O Claude monta as cenas, sincroniza a legenda com a voz, mixa trilha e efeitos e entrega o MP4 vertical."],
          ].map(([Icon, t, d], i) => { const I = Icon as typeof Layers; return <Reveal key={i} delay={i * 90}><div className="card card-pad" style={{ height: "100%" }}>
            <div className="flex items-center justify-between"><span className="plan-icon" style={{ ["--plan-accent" as string]: "var(--accent)" }}><I size={20} /></span><span className="mono muted" style={{ fontSize: 12 }}>0{i + 1}</span></div>
            <h3 style={{ fontSize: 19, margin: "22px 0 8px", letterSpacing: "-.02em" }}>{t as string}</h3>
            <p style={{ color: "var(--fg2)", fontSize: 14, lineHeight: 1.65, margin: 0 }}>{d as string}</p>
          </div></Reveal>; })}
        </div>
      </div>
    </section>

    {/* DENTRO DO JSON */}
    <section className="section">
      <div className="container-x">
        <Reveal><span className="eyebrow"><Braces size={14} /> Dentro de cada JSON</span></Reveal>
        <Reveal delay={60}><h2 className="section-title">Não é um prompt.<br /><span className="serif muted" style={{ fontStyle: "italic" }}>É um roteiro de direção completo.</span></h2></Reveal>
        <Reveal delay={120}><p className="section-sub">Cada arquivo traz o que um diretor, um motion designer e um mixador decidiriam juntos, com tempo marcado em segundos. O Claude só executa.</p></Reveal>
        <div className="bento" style={{ marginTop: 52 }}>
          <Reveal className="card card-pad" style={{ gridColumn: "span 3" }}>
            <Clapperboard size={20} style={{ color: "var(--accent2)" }} /><h3 style={{ fontSize: 20, margin: "16px 0 8px" }}>Cenas com tempo exato</h3>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.65 }}>Gancho, desenvolvimento, virada e CTA. Cada cena tem início e fim em segundos, fala, emoção da voz, visual, câmera, transição e efeitos sonoros.</p>
            <pre className="code-block" style={{ marginTop: 16, maxHeight: 250, fontSize: 11.5 }}>{SNIPPET}</pre>
          </Reveal>
          <Reveal className="card card-pad" style={{ gridColumn: "span 3" }} delay={80}>
            <AudioLines size={20} style={{ color: "var(--cyan)" }} /><h3 style={{ fontSize: 20, margin: "16px 0 8px" }}>Narração com emoção</h3>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.65 }}>Persona da voz, ajustes de estabilidade, tags de emoção como [whispers] e [excited], pausas dramáticas e o tempo de cada fala. Gere aqui mesmo com a sua chave e mande o .mp3 junto.</p>
            <div style={{ marginTop: 20, display: "flex", alignItems: "flex-end", gap: 3, height: 90 }}>
              {Array.from({ length: 64 }, (_, i) => <span key={i} style={{ flex: 1, borderRadius: 3, height: `${18 + Math.abs(Math.sin(i * .55) * Math.cos(i * .21)) * 82}%`, background: i < 26 ? "linear-gradient(var(--accent2), var(--accent))" : "rgba(255,255,255,.14)" }} />)}
            </div>
            <div className="flex flex-wrap gap-2" style={{ marginTop: 16 }}>{["[whispers]", "[excited]", "[sighs]", "[pause]"].map((t) => <span key={t} className="chip mono">{t}</span>)}</div>
          </Reveal>
          {[
            [Palette, "Direção de arte", "Paleta com papel de cada cor, fontes, texturas, luz e profundidade em camadas.", 2],
            [Camera, "Câmera e motion", "Dolly, parallax, impacto nos cortes, easing certo. Nada linear, nada de template.", 2],
            [Captions, "Legenda palavra a palavra", "1 a 3 palavras por vez, sincronizada com a voz, área segura do Reels respeitada.", 2],
            [Music2, "Trilha por seções", "Plano de composição com a duração de cada cena, sem vocal, com espaço para a voz.", 2],
            [Gauge, "Mixagem profissional", "EQ de voz, ducking da trilha, efeitos no volume certo e -14 LUFS.", 2],
            [CheckCircle2, "Controle de qualidade", "Checklist que o Claude cumpre antes de entregar: sincronia, área segura, volume.", 2],
          ].map(([Icon, t, d, span], i) => { const I = Icon as typeof Palette; return <Reveal key={i} className="card card-pad" style={{ gridColumn: `span ${span}` }} delay={i * 60}>
            <I size={20} style={{ color: "var(--accent2)" }} /><h3 style={{ fontSize: 18, margin: "16px 0 8px" }}>{t as string}</h3>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.65, margin: 0 }}>{d as string}</p>
          </Reveal>; })}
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
          {[...row, ...row].map((p, i) => <div key={i} style={{ width: 200, flexShrink: 0 }}><Cover palette={p.palette} title={p.title} number={p.number} demo={p.demo} small /></div>)}
        </div></div>)}
      </div>
    </section>

    {/* ELEVENLABS + COMUNIDADE */}
    <section className="section" style={{ paddingTop: 60 }}>
      <div className="container-x grid gap-5 lg:grid-cols-2">
        <Reveal className="card card-pad" style={{ padding: 34 }}>
          <span className="chip" style={{ color: "#67e8f9" }}><AudioLines size={13} /> ElevenLabs integrado</span>
          <h3 className="section-title" style={{ fontSize: "clamp(28px,3.2vw,40px)" }}>Escolha a voz. Ouça a prévia. <span className="serif" style={{ fontStyle: "italic", color: "#67e8f9" }}>Gere a narração.</span></h3>
          <p className="section-sub" style={{ fontSize: 16 }}>Conecte sua própria chave do ElevenLabs no perfil. A Máquina carrega as falas do estilo, você troca pelos dados da sua marca e baixa o .mp3 com o tempo de cada palavra. É só mandar os dois arquivos para o Claude mixar o vídeo.</p>
          <div style={{ marginTop: 24 }}><ElevenTutorial /></div>
        </Reveal>
        <Reveal className="card card-pad" style={{ padding: 34 }} delay={100}>
          <span className="chip chip-violet"><Users size={13} /> Comunidade</span>
          <h3 className="section-title" style={{ fontSize: "clamp(28px,3.2vw,40px)" }}>Crie, compartilhe e <span className="serif" style={{ fontStyle: "italic", color: "var(--violet-light)" }}>pegue estilos</span> de outros criadores.</h3>
          <p className="section-sub" style={{ fontSize: 16 }}>Publique seus próprios JSONs na comunidade, deixe disponíveis para quem quiser pegar, receba avaliações e comentários. Descubra o que está funcionando para outras pessoas.</p>
          <div className="flex flex-wrap gap-2" style={{ marginTop: 24 }}>
            <span className="chip"><Star size={13} style={{ color: "var(--accent2)" }} /> Avaliações</span>
            <span className="chip"><MessageSquareHeart size={13} /> Comentários</span>
            <span className="chip"><Plus size={13} /> Pegar para minha coleção</span>
          </div>
        </Reveal>
      </div>
    </section>

    {/* PREÇOS */}
    <section id="precos" className="section">
      <div className="aurora" style={{ opacity: .5 }} />
      <div className="container-x" style={{ position: "relative" }}>
        <div style={{ textAlign: "center" }}>
          <Reveal><span className="eyebrow"><Zap size={14} /> Preços</span></Reveal>
          <Reveal delay={60}><h2 className="section-title">Pague uma vez.<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>Use para sempre.</span></h2></Reveal>
          <Reveal delay={120}><p className="section-sub" style={{ marginInline: "auto" }}>Sem assinatura. Cada pacote vira créditos para liberar os estilos que você quiser no acervo. Pague no cartão ou no PIX.</p></Reveal>
        </div>
        <div className="grid gap-5 md:grid-cols-3" style={{ marginTop: 56, alignItems: "stretch" }}>
          {plans.map((p, i) => <Reveal key={p.id} delay={i * 90} style={{ height: "100%" }}>
            <article className={`plan-card${p.featured ? " featured" : ""}`} style={{ ["--plan-accent" as string]: PLAN_ACCENT[i] ?? "#ff6a1a", height: "100%" }}>
              {p.badge && <span className="plan-flag">{p.badge}</span>}
              <div className="flex items-center gap-3"><span className="plan-icon">{i === 2 ? <Crown size={21} /> : i === 1 ? <Sparkles size={21} /> : <Zap size={21} />}</span><h3 style={{ fontSize: 22, margin: 0 }}>{p.name}</h3></div>
              <div className="plan-price"><span>R$</span><strong>{brlNum(p.price_cents)}</strong><span style={{ fontSize: 13, color: "var(--muted)" }}>pagamento único</span></div>
              <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--fg2)" }}><strong style={{ color: "var(--white)" }}>{p.prompts} prompts</strong> · R$ {brlNum(Math.round(p.price_cents / p.prompts))} cada</p>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "14px 0 0" }}>{p.description}</p>
              <ul className="plan-features">{p.features.map((f) => <li key={f}><Check size={15} />{f}</li>)}</ul>
              <Link href={planHref(p.slug)} className={`btn ${p.featured ? "btn-primary" : "btn-glass"}`} style={{ marginTop: "auto", minHeight: 50 }}>Escolher {p.name} <ArrowRight size={16} /></Link>
            </article>
          </Reveal>)}
        </div>
        <p className="muted" style={{ textAlign: "center", fontSize: 13, marginTop: 22 }}>Pagamento seguro processado pela Stripe · Cartão de crédito ou PIX</p>
      </div>
    </section>

    {/* FAQ */}
    <section id="faq" className="section" style={{ paddingTop: 40 }}>
      <div className="container-x grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div><span className="eyebrow">Dúvidas</span><h2 className="section-title">Perguntas frequentes</h2></div>
        <div className="faq">
          {[
            ["Preciso saber programar?", "Não. Você copia o JSON e cola no Claude. O Claude escreve todo o código da animação, gera ou usa a narração, mixa e entrega o vídeo. Se o seu ambiente do Claude não puder renderizar, ele entrega o projeto e o comando pronto para gerar o MP4 no seu computador."],
            ["Funciona em qual Claude?", "No Claude com execução de código (claude.ai com ferramentas de código ou Claude Code). Os JSONs descrevem um pipeline padrão: HTML desenhado quadro a quadro, Playwright para capturar e FFmpeg para juntar o áudio."],
            ["Como funciona a narração com ElevenLabs?", "Você cria uma chave gratuita no ElevenLabs e cola no seu perfil (temos um tutorial de 5 passos). Na área de narração, escolhe a voz ouvindo a prévia, ajusta as falas e baixa o .mp3 + o arquivo de tempos. Os créditos de voz são da sua conta ElevenLabs."],
            ["Os prompts são meus para sempre?", "Sim. O pagamento é único. Cada pacote vira créditos: cada crédito libera um estilo do acervo, que fica na sua conta para copiar e baixar quando quiser."],
            ["Posso usar nos vídeos dos meus clientes?", "Pode. Os JSONs são roteiros de direção: o vídeo final é seu. Só não revenda os JSONs em si."],
            ["Como funciona a comunidade?", "Qualquer pessoa com conta pode publicar seus próprios JSONs. Se o autor deixar disponível, outras pessoas pegam de graça para a coleção, avaliam com estrelas e comentam."],
            ["Quais formas de pagamento?", "Cartão de crédito e PIX, em uma página de pagamento segura. Assim que o pagamento é confirmado, os créditos entram na sua conta."],
          ].map(([q, a]) => <details key={q}><summary>{q}<Plus size={20} /></summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>

    {/* CTA FINAL */}
    <section className="section" style={{ paddingTop: 20 }}>
      <div className="container-x">
        <Reveal className="card glow-border" style={{ padding: "clamp(36px,6vw,72px)", textAlign: "center", overflow: "hidden" }}>
          <div className="aurora" style={{ opacity: .6 }} />
          <div style={{ position: "relative" }}>
            <h2 className="section-title" style={{ fontSize: "clamp(36px,5.6vw,72px)" }}>Seu próximo vídeo<br /><span className="serif grad-text" style={{ fontStyle: "italic" }}>começa com um JSON.</span></h2>
            <p className="section-sub" style={{ marginInline: "auto" }}>Escolha um pacote, libere seus estilos e cole no Claude hoje mesmo.</p>
            <div className="flex flex-wrap justify-center gap-3" style={{ marginTop: 30 }}>
              <a href="#precos" className="btn btn-primary" style={{ minHeight: 52, padding: "0 28px" }}>Ver pacotes <ArrowRight size={17} /></a>
              <Link href={user ? "/app" : "/cadastro"} className="btn btn-glass" style={{ minHeight: 52, padding: "0 24px" }}>{user ? "Abrir meu painel" : "Criar conta grátis"}</Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>

    <footer style={{ borderTop: "1px solid var(--border)", padding: "34px 0 44px" }}>
      <div className="container-x flex flex-wrap items-center justify-between gap-4" style={{ fontSize: 13, color: "var(--muted)" }}>
        <span className="flex items-center gap-2"><LogoMark size={24} /> Máquina de Prompts · {new Date().getFullYear()}</span>
        <span className="flex gap-5"><Link href="/entrar">Entrar</Link><Link href="/cadastro">Criar conta</Link>{site.supportEmail && <a href={`mailto:${site.supportEmail}`}>Suporte</a>}{site.whatsapp && <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>}</span>
      </div>
    </footer>
  </main>;
}
