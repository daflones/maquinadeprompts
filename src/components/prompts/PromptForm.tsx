"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { toast } from "../ui/toast";
import { VideoField } from "./VideoField";
import { deleteVideo, uploadVideo, type PickedVideo } from "./video-upload";

type Init = { video_url?: string | null; poster_url?: string | null; community?: boolean; narration_mode?: "ready" | "custom"; id?: string; title?: string; category?: string; summary?: string; body?: string; palette?: string[]; visibility?: string; available?: boolean; duration_s?: number | null };
const TEMPLATE = JSON.stringify({
  maquina_de_prompts: { versao: "1.0", estilo: "Nome do seu estilo", categoria: "Sua categoria" },
  instrucoes_para_o_claude: ["Você é DIRETOR DE VÍDEO. Produza o vídeo descrito neste JSON 100% em código."],
  briefing: { marca: "[MARCA]", publico: "[PUBLICO]", cta_palavra: "[CTA_PALAVRA]" },
  formato: { resolucao: "1080x1920", fps: 30, duracao_alvo_s: 20, loudness: "-14 LUFS" },
  direcao_de_arte: { conceito: "", paleta: [{ hex: "#101016", papel: "fundo" }], tipografia: { destaque: "", texto: "" } },
  cenas: [{ n: 1, inicio_s: 0, fim_s: 2.5, funcao: "gancho", fala: "", visual: "", sfx: [] }],
  narracao: { falas: [{ id: "f1", cena: 1, texto: "[excited] ..." }] },
  trilha: { estilo: "", bpm: 110 },
}, null, 2);

export function PromptForm({ init, categories, access }: { init?: Init; categories: string[]; access: boolean }) {
  const router = useRouter();
  const [f, setF] = useState({ title: init?.title ?? "", category: init?.category ?? categories[0] ?? "Geral", summary: init?.summary ?? "", body: init?.body ?? "", visibility: init?.visibility ?? (access ? "community" : "private"), available: init?.available ?? true, duration_s: init?.duration_s ?? 20, palette: (init?.palette?.length ? init.palette : ["#101016", "#ff6a1a", "#ffb13d", "#8b5cf6"]), narration_mode: init?.narration_mode ?? "custom" });
  const [video, setVideo] = useState<PickedVideo | null>(null); const [current, setCurrent] = useState(init?.video_url ?? null); const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const jsonOk = (() => { if (!f.body.trim().startsWith("{")) return null; try { JSON.parse(f.body); return true; } catch { return false; } })();
  async function save() {
    setBusy(true); setErr("");
    const r = await fetch(init?.id ? `/api/prompts/${init.id}` : "/api/prompts", { method: init?.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, duration_s: Number(f.duration_s) || null }) });
    const d = await r.json();
    if (!r.ok) { setBusy(false); setErr(d.error ?? "Não deu certo."); return; }
    try {
      if (video) { setProgress(0); await uploadVideo(init?.id ?? d.id, video, setProgress); }
      else if (init?.video_url && !current) await deleteVideo(init.id!);
    } catch (e) {
      setBusy(false); setProgress(null);
      // editando, dá para tentar de novo aqui; recém-criado, o botão de envio está na página do prompt
      if (init?.id) { setErr((e as Error).message); return; }
      toast(`Prompt salvo, mas sem o vídeo. ${(e as Error).message}`); router.push(`/app/prompt/${d.slug}?nova=1`); router.refresh(); return;
    }
    setBusy(false);
    toast(init?.id ? "Salvo!" : f.visibility === "community" ? "Publicado!" : "Prompt criado!"); router.push(init?.id ? "/app/meus-prompts?tab=criados" : `/app/prompt/${d.slug}?nova=1`); router.refresh();
  }
  return <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
    <div className="card card-pad flex flex-col gap-4">
      <div><label className="label">Título</label><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex.: Cardápio em neon com beat" maxLength={120} /></div>
      <div><label className="label">Resumo (aparece no card)</label><input className="input" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} maxLength={400} placeholder="Cenário, movimento, para que serve" /></div>
      <div>
        <div className="flex items-center justify-between"><label className="label">JSON do vídeo (ou prompt em texto)</label>
          {!f.body && <button className="btn btn-xs btn-glass" onClick={() => setF({ ...f, body: TEMPLATE })}><Wand2 size={12} /> Usar modelo</button>}</div>
        <textarea className="textarea mono" style={{ minHeight: 420, fontSize: 12.5 }} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} spellCheck={false} />
        {jsonOk === false && <p className="hint" style={{ color: "#ffb3bf" }}>O JSON tem um erro de sintaxe. Você pode salvar mesmo assim, mas o Claude entende melhor um JSON válido.</p>}
        {jsonOk && <p className="hint" style={{ color: "#9ff0c3" }}>JSON válido.</p>}
      </div>
    </div>
    <div className="flex flex-col gap-4">
      <div className="card card-pad flex flex-col gap-4">
        <div><label className="label">Categoria</label><input className="input" list="cats" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /><datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></div>
        <div><label className="label">Duração (s)</label><input className="input" type="number" min={3} max={600} value={f.duration_s ?? ""} onChange={(e) => setF({ ...f, duration_s: Number(e.target.value) })} /></div>
        <div><label className="label">Paleta da capa</label><div className="flex gap-2">{f.palette.map((c, i) => <input key={i} type="color" value={c} onChange={(e) => { const p = [...f.palette]; p[i] = e.target.value; setF({ ...f, palette: p }); }} style={{ width: 44, height: 38, border: "1px solid var(--border)", borderRadius: 10, background: "transparent", padding: 2 }} />)}</div></div>
        <label className="flex items-center justify-between gap-3" style={{ fontSize: 14 }}><span><strong>Publicar na comunidade</strong><span className="hint" style={{ display: "block", marginTop: 2 }}>{access || f.visibility === "community" ? "Desligado = só você vê." : <><Link href="/app/planos" style={{ textDecoration: "underline" }}>Libere o acesso total</Link> para publicar.</>}</span></span>
          <button type="button" role="switch" aria-checked={f.visibility === "community"} className="switch" disabled={!access && f.visibility !== "community"} onClick={() => setF({ ...f, visibility: f.visibility === "community" ? "private" : "community" })}><span /></button></label>
        <label className="flex items-center justify-between gap-3" style={{ fontSize: 14, opacity: f.visibility === "community" ? 1 : .5 }}><span><strong>Disponível para pegar</strong><span className="hint" style={{ display: "block", marginTop: 2 }}>Outras pessoas podem copiar o JSON.</span></span>
          <button type="button" role="switch" aria-checked={f.available} className="switch" disabled={f.visibility !== "community"} onClick={() => setF({ ...f, available: !f.available })}><span /></button></label>
      </div>
      {init?.community !== false && <VideoField picked={video} current={current} poster={init?.poster_url} progress={progress}
        onPick={(p) => { setVideo(p); if (p.seconds >= 3) setF((x) => ({ ...x, duration_s: Math.min(600, Math.round(p.seconds)) })); }} onClear={() => video ? setVideo(null) : setCurrent(null)} />}
      <div className="card card-pad flex flex-col gap-3">
        <strong style={{ fontSize: 14 }}>Narração</strong>
        {([["custom", "Personalizada", "Quem pegar gera no ElevenLabs com as falas do JSON ou baixa o roteiro .txt para gravar."], ["ready", "Pronta (.mp3)", "Depois de publicar, você envia o .mp3 (ou gera aqui) e quem pegar só baixa."]] as const).map(([k, t, d]) =>
          <button key={k} type="button" onClick={() => setF({ ...f, narration_mode: k })} className={`co-method${f.narration_mode === k ? " on" : ""}`} style={{ border: `1px solid ${f.narration_mode === k ? "color-mix(in srgb, var(--accent) 50%, var(--border))" : "var(--border)"}`, borderRadius: 12 }}>
            <span className="co-radio" /><span><strong>{t}</strong><small style={{ display: "block", lineHeight: 1.45 }}>{d}</small></span></button>)}
        <p className="hint" style={{ margin: 0 }}>As falas ficam em <span className="mono">narracao.falas</span> no JSON. Você também pode editá-las depois na página de narração.</p>
      </div>
      {err && <p className="alert alert-error">{err}</p>}
      <button className="btn btn-primary" style={{ minHeight: 50 }} disabled={busy || f.title.length < 3 || f.body.length < 20} onClick={save}>{busy && <Loader2 size={16} className="spin" />}{init?.id ? "Salvar alterações" : f.visibility === "community" ? "Publicar prompt" : "Criar prompt"}</button>
    </div>
  </div>;
}
