"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, AudioLines, Copy, Download, KeyRound, Loader2, Pause, Play, Plus, Search, Trash2, Wand2 } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { copyText, toast } from "../ui/toast";

type Fala = { id: string; texto: string; pausa_depois_s?: number };
type Source = { id: string; slug: string; title: string; narration: { falas?: Fala[]; voice_settings?: Record<string, number | boolean>; voz?: { persona?: string; genero?: string; tom?: string } } | null };
type Voice = { id: string; name: string; category: string; preview: string | null; pt: boolean; accent: string; gender: string; age: string; use: string; description: string };
type Alignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
type Result = { url: string; blob: Blob; timings: Timings; srt: string };
type Timings = { versao: 1; gerado_por: string; prompt: string | null; voz: { id: string; nome: string }; modelo: string; duracao_s: number; falas: { id: string; texto: string; inicio: number; fim: number }[]; palavras: { texto: string; inicio: number; fim: number }[] };

const PLACEHOLDER = /\[([A-Z][A-Z0-9_]{2,})\]/g;
const isTag = (w: string) => /^\[[^\]]*\]$/.test(w);

function buildTimings(text: string, al: Alignment, lines: { id: string; texto: string; start: number; end: number }[], meta: { prompt: string | null; voice: Voice; model: string }): Timings {
  const words: Timings["palavras"] = [];
  let cur = "", s = -1, e = 0;
  const flush = () => { if (cur && !isTag(cur)) words.push({ texto: cur.replace(/^[[(]+|[\])]+$/g, ""), inicio: +s.toFixed(3), fim: +e.toFixed(3) }); cur = ""; s = -1; };
  let inTag = false;
  al.characters.forEach((ch, i) => {
    if (ch === "[") inTag = true;
    if (/\s/.test(ch) && !inTag) { flush(); return; }
    if (s < 0) s = al.character_start_times_seconds[i];
    e = al.character_end_times_seconds[i]; cur += ch;
    if (ch === "]") { inTag = false; if (isTag(cur)) { cur = ""; s = -1; } }
  });
  flush();
  const at = (idx: number, end = false) => {
    const arr = end ? al.character_end_times_seconds : al.character_start_times_seconds;
    return +(arr[Math.min(Math.max(idx, 0), arr.length - 1)] ?? 0).toFixed(3);
  };
  // Pulamos as tags no começo da fala para o início marcar a primeira palavra dita.
  const falas = lines.map((l) => {
    let st = l.start; const lead = text.slice(l.start, l.end).match(/^(\s*\[[^\]]*\]\s*)+/); if (lead) st += lead[0].length;
    return { id: l.id, texto: l.texto, inicio: at(st), fim: at(l.end - 1, true) };
  });
  const dur = al.character_end_times_seconds[al.character_end_times_seconds.length - 1] ?? 0;
  return { versao: 1, gerado_por: "Máquina de Prompts", prompt: meta.prompt, voz: { id: meta.voice.id, nome: meta.voice.name }, modelo: meta.model, duracao_s: +dur.toFixed(3), falas, palavras: words };
}

function toSrt(t: Timings) {
  const ts = (x: number) => { const ms = Math.round(x * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
  const out: string[] = []; let n = 1;
  for (let i = 0; i < t.palavras.length; i += 3) { const g = t.palavras.slice(i, i + 3); out.push(`${n++}\n${ts(g[0].inicio)} --> ${ts(g[g.length - 1].fim)}\n${g.map((w) => w.texto).join(" ")}\n`); }
  return out.join("\n");
}

export function NarrationStudio({ sources, initial, hasKey }: { sources: Source[]; initial: string | null; hasKey: boolean }) {
  const [sel, setSel] = useState<string | null>(initial ?? sources[0]?.slug ?? null);
  const src = sources.find((s) => s.slug === sel) ?? null;
  const [lines, setLines] = useState<Fala[]>([]);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [vErr, setVErr] = useState("");
  const [quota, setQuota] = useState<{ used: number | null; limit: number | null } | null>(null);
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [model, setModel] = useState("eleven_v3");
  const [voice, setVoice] = useState<Voice | null>(null);
  const [vq, setVq] = useState(""); const [onlyPt, setOnlyPt] = useState(false);
  const [settings, setSettings] = useState({ stability: 0.4, similarity_boost: 0.8, style: 0.3, speed: 1.0 });
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const f = src?.narration?.falas ?? [];
    setLines(f.length ? f.map((x) => ({ ...x })) : [{ id: "f1", texto: "" }]);
    const vs = src?.narration?.voice_settings;
    if (vs) setSettings((s) => ({ ...s, stability: Number(vs.stability ?? s.stability), similarity_boost: Number(vs.similarity_boost ?? s.similarity_boost), style: Number(vs.style ?? s.style), speed: Number(vs.speed ?? s.speed) }));
    setResult(null);
  }, [src]);

  useEffect(() => {
    if (!hasKey) return;
    fetch("/api/eleven/voices").then(async (r) => { const d = await r.json(); if (!r.ok) { setVErr(d.error ?? "Erro ao listar vozes."); return; } setVoices(d.voices); setQuota(d.quota); })
      .catch(() => setVErr("Falha de conexão."));
    fetch("/api/eleven/models").then((r) => r.json()).then((d) => { if (d.models?.length) { setModels(d.models); if (!d.models.some((m: { id: string }) => m.id === "eleven_v3")) setModel(d.models[0].id); } }).catch(() => {});
  }, [hasKey]);

  const placeholders = useMemo(() => [...new Set(lines.flatMap((l) => [...l.texto.matchAll(PLACEHOLDER)].map((m) => m[1])))], [lines]);
  const finalLines = useMemo(() => lines.map((l) => ({ ...l, texto: l.texto.replace(PLACEHOLDER, (m, k) => fields[k]?.trim() || m) })), [lines, fields]);
  const missing = placeholders.filter((k) => !fields[k]?.trim());
  const chars = finalLines.reduce((s, l) => s + l.texto.length, 0);
  const shownVoices = useMemo(() => (voices ?? []).filter((v) => (!onlyPt || v.pt) && (!vq || `${v.name} ${v.accent} ${v.gender} ${v.use} ${v.description}`.toLowerCase().includes(vq.toLowerCase()))), [voices, onlyPt, vq]);

  function preview(v: Voice) {
    if (!v.preview) return;
    if (playing === v.id) { audio.current?.pause(); setPlaying(null); return; }
    audio.current?.pause();
    const a = new Audio(v.preview); audio.current = a; a.onended = () => setPlaying(null); void a.play(); setPlaying(v.id);
  }

  async function generate() {
    if (!voice) { setErr("Escolha uma voz."); return; }
    const parts = finalLines.filter((l) => l.texto.trim());
    if (!parts.length) { setErr("Escreva ao menos uma fala."); return; }
    setBusy(true); setErr(""); setResult(null);
    // Une as falas com quebra dupla (o modelo faz uma pausa natural entre elas) e guarda as posições.
    let text = ""; const pos: { id: string; texto: string; start: number; end: number }[] = [];
    parts.forEach((l, i) => { if (i) text += "\n\n"; const start = text.length; text += l.texto.trim(); pos.push({ id: l.id, texto: l.texto.trim(), start, end: text.length }); });
    try {
      const r = await secureFetch<{ audio?: string; alignment?: Alignment; error?: string }>("/api/eleven/tts", { text, voice_id: voice.id, model_id: model, voice_settings: settings, prompt_id: src?.id ?? null });
      if (!r.ok || !r.data.audio || !r.data.alignment) { setErr(r.data.error ?? "Não foi possível gerar."); setBusy(false); return; }
      const bin = Uint8Array.from(atob(r.data.audio), (c) => c.charCodeAt(0));
      const blob = new Blob([bin], { type: "audio/mpeg" });
      const timings = buildTimings(text, r.data.alignment, pos, { prompt: src ? `${src.slug}` : null, voice, model });
      setResult({ url: URL.createObjectURL(blob), blob, timings, srt: toSrt(timings) });
      toast("Narração pronta!");
    } catch { setErr("Falha de conexão. Tente de novo."); }
    setBusy(false);
  }

  function download(name: string, data: Blob | string, type = "application/json") {
    const b = typeof data === "string" ? new Blob([data], { type }) : data;
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  if (!hasKey) return <div className="card card-pad flex flex-col items-start gap-4" style={{ padding: 34 }}>
    <span className="plan-icon" style={{ ["--plan-accent" as string]: "#22d3ee" }}><KeyRound size={20} /></span>
    <h2 style={{ margin: 0, fontSize: 22 }}>Conecte sua chave do ElevenLabs</h2>
    <p className="muted" style={{ margin: 0, maxWidth: 560, lineHeight: 1.6 }}>A narração usa a sua própria conta do ElevenLabs (os caracteres saem do seu plano). Conecte a chave no perfil para escolher vozes, ouvir prévias e gerar.</p>
    <Link href="/app/perfil" className="btn btn-primary">Ir para o perfil</Link>
  </div>;

  return <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
    <div className="flex flex-col gap-5 min-w-0">
      <section className="card card-pad flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div style={{ flex: "1 1 280px" }}><label className="label">Estilo (JSON) da narração</label>
            <select className="select" value={sel ?? ""} onChange={(e) => setSel(e.target.value || null)}>
              <option value="">Texto livre (sem estilo)</option>
              {sources.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
            </select></div>
          {src?.narration?.voz && <span className="chip" title={src.narration.voz.tom}>Voz sugerida: {src.narration.voz.persona} · {src.narration.voz.genero}</span>}
        </div>
        {sources.length === 0 && <p className="hint">Libere um estilo na loja para carregar as falas dele automaticamente. Ou escreva livremente abaixo.</p>}
      </section>

      {placeholders.length > 0 && <section className="card card-pad flex flex-col gap-3" style={{ borderColor: missing.length ? "color-mix(in srgb, var(--warn) 40%, var(--border))" : "color-mix(in srgb, var(--ok) 35%, var(--border))" }}>
        <h3 className="flex items-center gap-2" style={{ margin: 0, fontSize: 16 }}><Wand2 size={16} style={{ color: "var(--accent2)" }} /> Preencha os dados da sua marca</h3>
        <p className="hint" style={{ margin: 0 }}>Escreva como deve ser FALADO (números e preços por extenso: “vinte e nove reais”).</p>
        <div className="grid gap-3 sm:grid-cols-2">{placeholders.map((k) => <div key={k}><label className="label mono" style={{ fontSize: 12 }}>{k}</label><input className="input" value={fields[k] ?? ""} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} /></div>)}</div>
      </section>}

      <section className="card card-pad flex flex-col gap-3">
        <div className="flex items-center justify-between"><h3 style={{ margin: 0, fontSize: 16 }}>Falas</h3><span className="muted mono" style={{ fontSize: 12 }}>{chars} caracteres</span></div>
        <p className="hint" style={{ margin: 0 }}>Tags de emoção entre colchetes em minúsculas funcionam no Eleven v3: [whispers], [excited], [sighs], [laughs], [pause]. Reticências dão pausa; CAIXA ALTA dá ênfase.</p>
        {lines.map((l, i) => <div key={i} className="flex gap-2 items-start">
          <span className="mono muted" style={{ fontSize: 12, width: 26, paddingTop: 12 }}>{l.id}</span>
          <textarea className="textarea" style={{ minHeight: 60 }} value={l.texto} onChange={(e) => { const n = [...lines]; n[i] = { ...l, texto: e.target.value }; setLines(n); }} />
          <button className="icon-btn" style={{ marginTop: 6 }} aria-label="Remover fala" onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
        </div>)}
        <div><button className="btn btn-glass btn-xs" onClick={() => setLines([...lines, { id: `f${lines.length + 1}`, texto: "" }])}><Plus size={12} /> Adicionar fala</button></div>
      </section>

      <section className="card card-pad flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 style={{ margin: 0, fontSize: 16 }}>Escolha a voz</h3>
          {quota?.limit ? <span className="chip">{(quota.used ?? 0).toLocaleString("pt-BR")} / {quota.limit.toLocaleString("pt-BR")} caracteres no mês</span> : null}</div>
        <div className="flex flex-wrap gap-2 items-center">
          <div style={{ position: "relative", flex: "1 1 220px" }}><Search size={15} style={{ position: "absolute", left: 12, top: 13, color: "var(--muted)" }} /><input className="input" style={{ paddingLeft: 34 }} placeholder="Buscar voz, sotaque, estilo…" value={vq} onChange={(e) => setVq(e.target.value)} /></div>
          <label className="flex items-center gap-2" style={{ fontSize: 13 }}><button type="button" role="switch" aria-checked={onlyPt} className="switch" onClick={() => setOnlyPt(!onlyPt)}><span /></button> Só vozes verificadas em português</label>
        </div>
        {vErr && <p className="alert alert-error">{vErr}</p>}
        {!voices && !vErr && <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 64 }} />)}</div>}
        <div className="grid gap-2 sm:grid-cols-2" style={{ maxHeight: 420, overflowY: "auto", paddingRight: 4 }}>
          {shownVoices.map((v) => <div key={v.id} role="button" tabIndex={0} onClick={() => setVoice(v)} onKeyDown={(e) => e.key === "Enter" && setVoice(v)} className="co-method" style={{ border: `1px solid ${voice?.id === v.id ? "color-mix(in srgb, var(--accent) 55%, var(--border))" : "var(--border)"}`, background: voice?.id === v.id ? "color-mix(in srgb, var(--accent) 9%, transparent)" : "transparent", borderRadius: 12 }}>
            <button type="button" className="icon-btn" aria-label={`Ouvir ${v.name}`} onClick={(e) => { e.stopPropagation(); preview(v); }} disabled={!v.preview} style={{ borderRadius: "50%", flexShrink: 0, color: playing === v.id ? "var(--accent2)" : undefined }}>{playing === v.id ? <Pause size={14} /> : <Play size={14} />}</button>
            <span style={{ minWidth: 0 }}><strong style={{ fontSize: 14 }}>{v.name}</strong><small style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{[v.gender, v.age, v.accent, v.use].filter(Boolean).join(" · ") || v.category}{v.pt ? " · PT ✓" : ""}</small></span>
          </div>)}
        </div>
      </section>
    </div>

    <aside className="flex flex-col gap-4" style={{ position: "sticky", top: 20, alignSelf: "start" }}>
      <section className="card card-pad flex flex-col gap-4">
        <h3 style={{ margin: 0, fontSize: 16 }}>Ajustes da voz</h3>
        <div><label className="label">Modelo</label><select className="select" value={model} onChange={(e) => setModel(e.target.value)}>{(models.length ? models : [{ id: "eleven_v3", name: "Eleven v3" }]).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        {([["stability", "Estabilidade", 0, 1, .05, "mais baixa = mais expressiva (0,35–0,45 é o ponto bom)"], ["similarity_boost", "Similaridade", 0, 1, .05, ""], ["style", "Estilo / exagero", 0, 1, .05, ""], ["speed", "Velocidade", .7, 1.2, .01, ""]] as const).map(([k, l, min, max, step, hint]) => <div key={k}>
          <div className="flex justify-between" style={{ fontSize: 13 }}><span className="label" style={{ margin: 0 }}>{l}</span><span className="mono muted">{settings[k].toFixed(2)}</span></div>
          <input type="range" min={min} max={max} step={step} value={settings[k]} onChange={(e) => setSettings({ ...settings, [k]: Number(e.target.value) })} style={{ width: "100%", accentColor: "#ff6a1a" }} />
          {hint && <p className="hint" style={{ marginTop: 2 }}>{hint}</p>}
        </div>)}
        <div className="co-block" style={{ padding: "10px 14px", fontSize: 13 }}>Voz: <strong>{voice?.name ?? "nenhuma escolhida"}</strong></div>
        {missing.length > 0 && <p className="alert" style={{ borderColor: "color-mix(in srgb, var(--warn) 40%, transparent)", color: "#ffd9a0", display: "flex", gap: 8 }}><AlertTriangle size={16} style={{ flexShrink: 0 }} /> Ainda faltam {missing.length} campo(s) da marca. Eles seriam lidos como estão.</p>}
        {err && <p className="alert alert-error">{err}</p>}
        <button className="co-pay" disabled={busy || !voice} onClick={generate} style={{ position: "relative" }}>{busy ? <Loader2 size={16} className="spin" /> : <AudioLines size={16} />}{busy ? "Gerando narração…" : `Gerar narração (${chars} caracteres)`}</button>
      </section>
      {result && <section className="card card-pad flex flex-col gap-3 co-aurora" style={{ position: "relative", borderColor: "color-mix(in srgb, var(--ok) 40%, var(--border))" }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>Pronta · {result.timings.duracao_s.toFixed(1)}s</h3>
        <audio controls src={result.url} style={{ width: "100%" }} />
        <div className="grid gap-2">
          <button className="btn btn-primary btn-sm" onClick={() => download("narracao.mp3", result.blob)}><Download size={14} /> narracao.mp3</button>
          <button className="btn btn-glass btn-sm" onClick={() => download("narracao_timings.json", JSON.stringify(result.timings, null, 2))}><Download size={14} /> narracao_timings.json</button>
          <button className="btn btn-glass btn-sm" onClick={() => download("narracao.srt", result.srt, "text/plain")}><Download size={14} /> legenda .srt</button>
          <button className="btn btn-ghost btn-sm" onClick={() => copyText(`Use o JSON de vídeo abaixo. Anexei narracao.mp3 e narracao_timings.json gerados na Máquina de Prompts: use esse áudio como relógio do vídeo (não gere outra voz), posicione cada cena pelo início da fala de mesmo id e a legenda palavra a palavra pelos tempos de "palavras". Depois mixe com trilha e efeitos conforme o JSON.`, "Instrução copiada!")}><Copy size={14} /> Copiar instrução para o Claude</button>
        </div>
        <p className="hint" style={{ margin: 0 }}>Mande para o Claude: o JSON do estilo + narracao.mp3 + narracao_timings.json.</p>
      </section>}
    </aside>
  </div>;
}
