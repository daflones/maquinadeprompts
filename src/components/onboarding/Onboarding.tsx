"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, AudioLines, Braces, Briefcase, Check, Clapperboard, Compass, Download, Eye, Heart, Megaphone, MessageCircle, Play, Rocket, Sparkles,
  Star, Store, User, Users, Wand2,
} from "lucide-react";
import { LogoMark } from "../ui/Logo";
import { Cover } from "../ui/Cover";
import { FlipCard } from "../fx/FlipCard";

type Video = { url: string; poster: string | null; title: string };
type Style = { slug: string; title: string; category: string; palette: string[]; number: number | null; summary: string };

const GOALS = [
  { v: "negocio", t: "Vídeos para o meu negócio", d: "Cardápio, produto, serviço, promoção.", i: Briefcase },
  { v: "clientes", t: "Conteúdo para clientes", d: "Agência, social media, freela.", i: Users },
  { v: "anuncios", t: "Anúncios que vendem", d: "Reels e criativos para tráfego pago.", i: Megaphone },
  { v: "perfil", t: "Conteúdo para o meu perfil", d: "Crescer no Instagram e TikTok.", i: Heart },
  { v: "explorar", t: "Só quero explorar", d: "Ver o que a máquina faz.", i: Compass },
];
const ORIGENS = ["Instagram", "TikTok", "YouTube", "Indicação", "Google", "Outro"];
const TOUR = [
  { k: "estilo", n: "01", t: "Escolha o estilo", d: "O acervo tem 200 estilos. Cada um é um JSON de direção completo: cenas com tempo marcado, câmera, legendas palavra a palavra, trilha e efeitos. 1 crédito libera 1 estilo, para sempre.", tip: "Toque nos cartões para ver o que tem dentro.", i: Store },
  { k: "voz", n: "02", t: "Dê voz ao vídeo", d: "Conecte sua chave do ElevenLabs, escolha a voz ouvindo a prévia e gere o .mp3 com o tempo de cada palavra. Prefere a sua voz? Baixe o roteiro em .txt e grave do seu jeito. Alguns prompts já vêm com narração pronta.", tip: "A narração puxa as falas do prompt sozinha.", i: AudioLines },
  { k: "claude", n: "03", t: "Cole no Claude", d: "Mande o JSON (e o .mp3, se tiver) para o Claude. Ele escreve o código da animação, sincroniza a legenda com a voz, mixa trilha e efeitos e entrega o MP4 vertical, pronto para postar.", tip: "Sem editor de vídeo. Sem template.", i: Braces },
  { k: "comunidade", n: "04", t: "Crie e troque na comunidade", d: "Publique seus próprios JSONs, deixe disponíveis para pegar, receba estrelas e comentários. Em Meus prompts você separa o que comprou, o que pegou e o que criou, e oculta uma publicação com um toque.", tip: "Os melhores prompts sobem no ranking.", i: Users },
];

export function Onboarding({ name, credits, hasKey, videos, styles, plano, replay }: { name: string; credits: number; hasKey: boolean; videos: Video[]; styles: Style[]; plano: string | null; replay: boolean }) {
  const router = useRouter();
  const first = (name || "").trim().split(/\s+/)[0];
  const [step, setStep] = useState(0); // 0 boas-vindas · 1 objetivo · 2 convite · 3..6 tour · 7 fim
  const [goal, setGoal] = useState<string | null>(null);
  const [origem, setOrigem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = (b: Record<string, unknown>) => fetch("/api/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => {});
  const next = () => setStep((s) => Math.min(7, s + 1));
  const prev = () => setStep((s) => Math.max(0, s - 1));
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === "INPUT") return; if (e.key === "ArrowRight" && step !== 1 && step !== 2 && step < 7) next(); if (e.key === "ArrowLeft" && step > 0) prev(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [step]);
  async function finish(href: string) {
    setBusy(true); await save({ goal: goal ?? undefined, origem: origem ?? undefined, tour: step >= 3, done: true });
    router.replace(href); router.refresh();
  }
  const total = 8;
  const v = (i: number) => videos[i % Math.max(1, videos.length)];

  return <div className="onb">
    <div className="onb-box">
      <div className="flex items-center justify-between" style={{ marginBottom: 22 }}>
        <span className="flex items-center gap-2.5"><LogoMark size={30} /><strong style={{ letterSpacing: "-.02em" }}>Máquina<span className="muted" style={{ fontWeight: 400 }}> de Prompts</span></strong></span>
        {step < 7 && <button className="btn btn-ghost btn-sm" onClick={() => step >= 3 ? setStep(7) : finish("/app")} disabled={busy}>{step >= 3 ? "Pular tour" : replay ? "Fechar" : "Pular"}</button>}
      </div>
      <div className="onb-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i === step ? "on" : ""} style={i < step ? { background: "rgba(255,106,26,.5)" } : {}} />)}</div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 24, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -18, filter: "blur(8px)" }} transition={{ duration: .45, ease: [.2, .8, .2, 1] }}>

          {step === 0 && <div style={{ textAlign: "center" }}>
            <div style={{ position: "relative", height: 300, marginBottom: 10 }}>
              {[0, 1, 2].map((i) => v(i) && <motion.div key={i} initial={{ opacity: 0, y: 80, rotate: 0 }} animate={{ opacity: 1, y: i === 1 ? 0 : 30, rotate: (i - 1) * 10 }} transition={{ delay: .15 + i * .12, type: "spring", stiffness: 90, damping: 14 }}
                className="vphone" style={{ position: "absolute", left: `calc(50% + ${(i - 1) * 150}px)`, translate: "-50% 0", width: i === 1 ? 160 : 132, zIndex: i === 1 ? 2 : 1, top: 0 }}>
                <div className="scr"><video src={v(i).url} poster={v(i).poster ?? undefined} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
              </motion.div>)}
            </div>
            <span className="eyebrow"><Sparkles size={13} /> Conta criada</span>
            <h1 style={{ marginTop: 14 }}>Bem-vindo à Máquina{first ? `, ${first}` : ""}.<br /><span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>Aqui você não edita vídeo. Você dirige.</span></h1>
            <p className="lead">Esses três vídeos foram feitos 100% em código, a partir de um JSON. Em menos de um minuto eu te mostro como você vai fazer igual.</p>
            <button className="btn btn-primary" style={{ marginTop: 28, minHeight: 52, padding: "0 28px" }} onClick={next}>Vamos lá <ArrowRight size={17} /></button>
          </div>}

          {step === 1 && <div style={{ textAlign: "center" }}>
            <span className="eyebrow">Antes de começar</span>
            <h1 style={{ marginTop: 14, fontSize: "clamp(28px,4.4vw,50px)" }}>{first ? `${first}, me` : "Me"} conta: o que você quer criar primeiro?</h1>
            <p className="lead">Assim eu deixo o seu painel com a sua cara. Dá para mudar depois.</p>
            <div className="onb-choice">{GOALS.map((g) => <button key={g.v} className={goal === g.v ? "on" : ""} onClick={() => setGoal(g.v)}>
              <span className="plan-icon" style={{ ["--plan-accent" as string]: goal === g.v ? "var(--accent)" : "#8c8994", width: 40, height: 40 }}><g.i size={18} /></span>
              <strong>{g.t}</strong><span style={{ fontSize: 13 }}>{g.d}</span>{goal === g.v && <Check size={16} style={{ position: "absolute", top: 16, right: 16, color: "var(--accent)" }} />}
            </button>)}</div>
            <p className="muted" style={{ fontSize: 13, marginTop: 26 }}>E por onde você conheceu a gente? <span style={{ opacity: .7 }}>(opcional)</span></p>
            <div className="flex flex-wrap justify-center gap-2" style={{ marginTop: 10 }}>{ORIGENS.map((o) => <button key={o} className={`chip${origem === o ? " chip-accent" : ""}`} style={{ cursor: "pointer", height: 34, padding: "0 14px" }} onClick={() => setOrigem(origem === o ? null : o)}>{o}</button>)}</div>
            <div className="flex justify-center gap-3" style={{ marginTop: 30 }}>
              <button className="btn btn-ghost" onClick={prev}><ArrowLeft size={16} /> Voltar</button>
              <button className="btn btn-primary" disabled={!goal} onClick={() => { save({ goal, origem: origem ?? undefined }); next(); }}>Continuar <ArrowRight size={16} /></button>
            </div>
          </div>}

          {step === 2 && <div style={{ textAlign: "center" }}>
            <span className="eyebrow"><Play size={13} /> Tour guiado</span>
            <h1 style={{ marginTop: 14, fontSize: "clamp(30px,4.8vw,56px)" }}>Quer ver a máquina funcionando{first ? `, ${first}` : ""}?</h1>
            <p className="lead">São 4 telas rápidas: escolher o estilo, dar voz, colar no Claude e publicar. Você sai daqui sabendo exatamente onde clicar.</p>
            <div className="grid gap-3 sm:grid-cols-4" style={{ marginTop: 30, textAlign: "left" }}>{TOUR.map((t) => <div key={t.k} className="card" style={{ padding: 16 }}><span className="mono muted" style={{ fontSize: 11 }}>{t.n}</span><div className="flex items-center gap-2" style={{ marginTop: 8 }}><t.i size={16} style={{ color: "var(--accent2)" }} /><strong style={{ fontSize: 14 }}>{t.t}</strong></div></div>)}</div>
            <div className="flex flex-wrap justify-center gap-3" style={{ marginTop: 30 }}>
              <button className="btn btn-primary" style={{ minHeight: 52, padding: "0 26px" }} onClick={next}>Sim, quero ver <ArrowRight size={17} /></button>
              <button className="btn btn-ghost" style={{ minHeight: 52 }} onClick={() => setStep(7)}>Agora não</button>
            </div>
          </div>}

          {step >= 3 && step <= 6 && (() => { const t = TOUR[step - 3]; return <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr] items-center">
            <div>
              <span className="mono" style={{ fontSize: 13, color: "var(--accent2)" }}>PASSO {t.n} DE 04</span>
              <h1 style={{ marginTop: 10, fontSize: "clamp(30px,4.2vw,52px)" }}>{t.t}</h1>
              <p className="lead" style={{ marginInline: 0 }}>{t.d}</p>
              <p className="flex items-center gap-2" style={{ fontSize: 13, color: "var(--fg2)", marginTop: 16 }}><Wand2 size={14} style={{ color: "var(--accent2)" }} /> {t.tip}</p>
              <div className="flex gap-3" style={{ marginTop: 26 }}>
                <button className="btn btn-ghost" onClick={prev}><ArrowLeft size={16} /> Voltar</button>
                <button className="btn btn-primary" onClick={next}>{step === 6 ? "Concluir tour" : "Próximo"} <ArrowRight size={16} /></button>
              </div>
            </div>
            <div className="onb-stage">{t.k === "estilo" ? <StageEstilo styles={styles} /> : t.k === "voz" ? <StageVoz /> : t.k === "claude" ? <StageClaude video={v(1)} /> : <StageComunidade />}</div>
          </div>; })()}

          {step === 7 && <div style={{ textAlign: "center" }}>
            <motion.div initial={{ scale: .3, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 12 }} style={{ display: "inline-grid" }}><LogoMark size={76} /></motion.div>
            <h1 style={{ marginTop: 22 }}>Pronto{first ? `, ${first}` : ""}.<br /><span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>A máquina é sua.</span></h1>
            <p className="lead">{credits > 0 ? `Você tem ${credits} crédito${credits > 1 ? "s" : ""}. Escolha o primeiro estilo e cole no Claude hoje mesmo.` : "Seu painel já está ligado. Escolha um pacote para liberar seus primeiros estilos, ou comece pela comunidade, que é de graça."}</p>
            <div className="grid gap-3 sm:grid-cols-3" style={{ marginTop: 28, textAlign: "left" }}>
              {[[credits > 0 || plano ? Store : Sparkles, credits > 0 ? "Escolher meu primeiro estilo" : plano ? "Finalizar meu pacote" : "Ver pacotes", credits > 0 ? "/app/loja" : plano ? `/app/planos?plano=${encodeURIComponent(plano)}` : "/app/planos"],
                [Users, "Explorar a comunidade", "/app/comunidade"],
                [hasKey ? AudioLines : User, hasKey ? "Gerar uma narração" : "Conectar o ElevenLabs", hasKey ? "/app/narracao" : "/app/perfil"]].map(([I, l, h], i) => { const Icon = I as typeof Store; return <button key={i} className={`card spot-ring${i === 0 ? " glow-border" : ""}`} disabled={busy} onClick={() => finish(h as string)} style={{ padding: 18, textAlign: "left", cursor: "pointer", color: "inherit", display: "flex", alignItems: "center", gap: 12 }}>
                <span className="plan-icon" style={{ ["--plan-accent" as string]: i === 0 ? "var(--accent)" : "#b69cff", width: 40, height: 40 }}><Icon size={18} /></span><strong style={{ fontSize: 14, flex: 1 }}>{l as string}</strong><ArrowRight size={15} /></button>; })}
            </div>
            <button className="btn btn-ghost" style={{ marginTop: 18 }} disabled={busy} onClick={() => finish("/app")}><Rocket size={15} /> Ir para o painel</button>
          </div>}
        </motion.div>
      </AnimatePresence>
    </div>
  </div>;
}

/* ---------------- Palcos do tour ---------------- */
function StageEstilo({ styles }: { styles: Style[] }) {
  const list = styles.length ? styles : [{ slug: "a", title: "Trailer Noir", category: "Cinema & Trailer", palette: ["#0a0a0a", "#d4d4d4", "#ff2b2b", "#f5f5f5"], number: 1, summary: "" }];
  return <div style={{ padding: 22, display: "grid", gap: 12, gridTemplateColumns: `repeat(${Math.min(3, list.length)}, 1fr)` }}>
    {list.slice(0, 3).map((s, i) => <motion.div key={s.slug} initial={{ opacity: 0, y: 40, rotate: (i - 1) * 6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: .1 + i * .12, type: "spring", stiffness: 110, damping: 15 }}>
      <FlipCard className="step-card" style={{ height: 300 }} front={<div style={{ padding: 8, height: "100%" }}><Cover palette={s.palette} title={s.title} number={s.number} demo={null} /></div>}
        back={<div style={{ padding: 16, height: "100%", background: "#0c0b10", display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="chip" style={{ alignSelf: "flex-start", fontSize: 10.5 }}>{s.category}</span>
          <pre className="mono" style={{ margin: 0, fontSize: 10.5, lineHeight: 1.6, color: "var(--fg2)", whiteSpace: "pre-wrap" }}>{`"cenas": [\n  { "funcao": "gancho",\n    "inicio_s": 0, "fim_s": 2.6,\n    "camera": "dolly-in",\n    "sfx": ["whoosh"] },\n  ...\n],\n"legendas": "palavra a palavra",\n"trilha": { "bpm": 112 }`}</pre>
          <span className="chip chip-accent" style={{ marginTop: "auto", alignSelf: "flex-start", fontSize: 11 }}><Sparkles size={11} /> 1 crédito</span>
        </div>} />
    </motion.div>)}
  </div>;
}

function StageVoz() {
  const falas = ["[excited] Olha isso aqui…", "Pão brioche selado na chapa.", "Comenta EU QUERO e garante o seu."];
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => (x + 1) % 4), 1300); return () => clearInterval(t); }, []);
  return <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 12 }}>
    <div className="flex gap-2 flex-wrap">{["Yuri · narrador", "Carioca hype", "Sky · calma"].map((v, i) => <span key={v} className={`chip${i === 1 ? " chip-accent" : ""}`} style={{ height: 34 }}><Play size={12} /> {v}</span>)}</div>
    <div className="card" style={{ padding: 16 }}>
      <small className="muted">Falas puxadas do prompt</small>
      {falas.map((f, i) => <motion.div key={i} animate={{ opacity: i < n ? 1 : .25, x: i < n ? 0 : -6 }} className="flex items-center gap-3" style={{ padding: "9px 0", borderBottom: i < 2 ? "1px solid var(--border)" : 0, fontSize: 14 }}>
        <span className="mono muted" style={{ fontSize: 11 }}>f{i + 1}</span><span style={{ flex: 1 }}>{f}</span>{i < n && <Check size={14} style={{ color: "var(--ok)" }} />}</motion.div>)}
    </div>
    <div className="card" style={{ padding: 16 }}>
      <div className="flex items-center justify-between" style={{ fontSize: 13 }}><strong className="flex items-center gap-2"><AudioLines size={15} style={{ color: "var(--accent2)" }} /> narracao.mp3</strong><span className="mono muted">00:0{Math.min(9, n * 3)}</span></div>
      <div className="wave" style={{ marginTop: 10 }}>{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ height: `${30 + Math.abs(Math.sin(i * .7)) * 70}%`, animationDelay: `${(i % 12) * -.08}s`, opacity: i / 48 < n / 3 ? 1 : .2 }} />)}</div>
    </div>
    <div className="flex gap-2 flex-wrap"><span className="pill-mode ready"><Download size={12} /> narração pronta</span><span className="pill-mode custom"><User size={12} /> roteiro .txt para gravar</span></div>
  </div>;
}

function StageClaude({ video }: { video?: Video }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setInterval(() => setP((x) => (x >= 100 ? 0 : x + 4)), 140); return () => clearInterval(t); }, []);
  const done = p >= 96;
  return <div style={{ padding: 22, display: "grid", gap: 16, gridTemplateColumns: "1fr 150px", alignItems: "center" }}>
    <div className="flex flex-col gap-3" style={{ fontSize: 13.5 }}>
      <div style={{ alignSelf: "flex-end", maxWidth: "88%", padding: "12px 14px", borderRadius: "16px 16px 4px 16px", background: "rgba(255,106,26,.14)", border: "1px solid rgba(255,106,26,.3)" }}>
        <div className="flex gap-2 flex-wrap" style={{ marginBottom: 6 }}><span className="chip mono" style={{ fontSize: 11 }}><Braces size={11} /> estilo.json</span><span className="chip mono" style={{ fontSize: 11 }}><AudioLines size={11} /> narracao.mp3</span></div>
        Faz esse vídeo pra minha hamburgueria 🍔
      </div>
      <div style={{ maxWidth: "92%", padding: "12px 14px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,.05)", border: "1px solid var(--border)" }}>
        <strong style={{ fontSize: 12, color: "var(--accent2)" }}>Claude</strong>
        <p style={{ margin: "6px 0 10px", color: "var(--fg2)" }} className={done ? "" : "typing"}>{done ? "Pronto! Vídeo 1080x1920, 19s, legenda sincronizada e mix em -14 LUFS." : `Renderizando cena ${Math.min(7, Math.floor(p / 14) + 1)} de 7…`}</p>
        <div style={{ height: 6, borderRadius: 6, background: "rgba(255,255,255,.08)", overflow: "hidden" }}><div style={{ width: `${p}%`, height: "100%", background: "linear-gradient(90deg,#ffb13d,#ff6a1a)" }} /></div>
      </div>
    </div>
    <motion.div className="vphone" animate={{ scale: done ? 1.04 : 1, rotate: done ? -2 : 0 }} style={{ width: 150 }}>
      <div className="scr">{video ? <video src={video.url} poster={video.poster ?? undefined} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover", filter: done ? "none" : "blur(6px) brightness(.6)", transition: "filter .4s" }} /> : <div style={{ height: "100%", display: "grid", placeItems: "center" }}><Clapperboard /></div>}</div>
    </motion.div>
  </div>;
}

function StageComunidade() {
  const [s, setS] = useState(0); const [vis, setVis] = useState(true);
  useEffect(() => { const t = setInterval(() => setS((x) => (x >= 5 ? 0 : x + 1)), 700); const u = setInterval(() => setVis((x) => !x), 2600); return () => { clearInterval(t); clearInterval(u); }; }, []);
  return <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 12 }}>
    <div className="card" style={{ padding: 16, display: "flex", gap: 14, alignItems: "center" }}>
      <div style={{ width: 70, flexShrink: 0 }}><Cover palette={["#120c08", "#ffb432", "#ff5a1f", "#fff1da"]} title="" number={null} demo={null} small /></div>
      <div style={{ flex: 1, minWidth: 0 }}><strong>Cardápio noturno premium</strong><div className="muted" style={{ fontSize: 12.5 }}>por você · Comida & Delivery</div>
        <div className="flex items-center gap-1" style={{ marginTop: 6, color: "var(--accent2)" }}>{[1, 2, 3, 4, 5].map((k) => <Star key={k} size={15} fill={k <= s ? "currentColor" : "none"} />)}<span className="muted" style={{ fontSize: 12, marginLeft: 6 }}>{s ? `${s}.0` : "—"}</span></div></div>
      <button className="chip" style={{ height: 32 }} aria-label="visibilidade"><Eye size={13} style={{ opacity: vis ? 1 : .3 }} /> {vis ? "Público" : "Oculto"}</button>
    </div>
    {["Ficou absurdo no meu delivery 🔥", "Peguei e troquei só as cores. Top!"].map((c, i) => <motion.div key={c} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .4 + i * .5 }} className="flex gap-3" style={{ fontSize: 13.5 }}>
      <span style={{ width: 30, height: 30, borderRadius: "50%", background: i ? "#8b5cf6" : "#22d3ee", flexShrink: 0 }} /><div className="card" style={{ padding: "10px 12px", flex: 1 }}><MessageCircle size={12} style={{ color: "var(--muted)" }} /> {c}</div></motion.div>)}
    <div className="tabs" style={{ alignSelf: "flex-start" }}><span className="on" style={{ padding: "6px 12px", borderRadius: 10 }}>Todos</span><span style={{ padding: "6px 12px" }}>Do acervo</span><span style={{ padding: "6px 12px" }}>Da comunidade</span><span style={{ padding: "6px 12px" }}>Criados</span></div>
  </div>;
}
