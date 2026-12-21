"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AudioLines, Check, Download, FileText, Loader2, Mic, Trash2, Upload, User, Wand2 } from "lucide-react";
import { toast } from "../ui/toast";

type Props = { id: string; slug: string; mode: "ready" | "custom"; hasAudio: boolean; falas: number; owner: boolean; access: boolean; fresh?: boolean };

/** Narração do prompt: pronta (.mp3 do criador) ou personalizada (roteiro .txt ou ElevenLabs). Dono gerencia o .mp3. */
export function NarrationPanel({ id, slug, mode, hasAudio, falas, owner, access, fresh }: Props) {
  const router = useRouter();
  const [pick, setPick] = useState<"ready" | "custom">(hasAudio ? "ready" : "custom");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function upload(f: File) {
    if (f.size > 15 * 1024 * 1024) { toast("Arquivo grande demais (máx. 15 MB)."); return; }
    setBusy(true);
    const r = await fetch(`/api/prompts/${id}/audio`, { method: "POST", headers: { "Content-Type": f.type || "audio/mpeg" }, body: f });
    const d = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { toast(d.error ?? "Não deu certo."); return; }
    toast("Narração pronta enviada!"); setPick("ready"); router.refresh();
  }
  async function remove() {
    if (!confirm("Remover a narração pronta deste prompt?")) return;
    setBusy(true); await fetch(`/api/prompts/${id}/audio`, { method: "DELETE" }); setBusy(false); router.refresh();
  }
  const opt = (k: "ready" | "custom", icon: React.ReactNode, title: string, sub: string, disabled?: boolean) =>
    <button type="button" disabled={disabled} onClick={() => setPick(k)} className={`co-method${pick === k ? " on" : ""}`} style={{ border: `1px solid ${pick === k ? "color-mix(in srgb, var(--accent) 50%, var(--border))" : "var(--border)"}`, borderRadius: 14, flex: "1 1 240px", opacity: disabled ? .45 : 1 }}>
      <span className="co-radio" /><span className="co-m-ico">{icon}</span><span style={{ minWidth: 0 }}><strong>{title}</strong><small style={{ display: "block" }}>{sub}</small></span></button>;

  return <section className="card card-pad flex flex-col gap-4" style={fresh ? { borderColor: "color-mix(in srgb, var(--ok) 45%, var(--border))" } : undefined}>
    {fresh && <p className="alert alert-ok" style={{ margin: 0 }}><Check size={14} style={{ display: "inline", marginRight: 6 }} />Prompt publicado! Agora escolha como fica a narração: gere no ElevenLabs, envie o seu .mp3 ou deixe personalizada para quem pegar.</p>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2" style={{ fontSize: 17, margin: 0 }}><AudioLines size={17} style={{ color: "var(--accent2)" }} /> Narração</h2>
      <span className={`pill-mode ${mode === "ready" ? "ready" : "custom"}`}>{mode === "ready" ? <><AudioLines size={11} /> narração pronta</> : <><User size={11} /> personalizada</>}</span>
    </div>
    {access ? <>
      <div className="flex flex-wrap gap-2">
        {opt("ready", <AudioLines size={18} />, "Narração pronta", hasAudio ? "Baixe o .mp3 e mande junto com o JSON" : "Este prompt ainda não tem .mp3", !hasAudio)}
        {opt("custom", <Mic size={18} />, "Narração personalizada", falas ? `Gere com a sua voz favorita ou grave as ${falas} falas` : "Escreva as falas e gere ou grave")}
      </div>
      {pick === "ready" && hasAudio && <div className="co-block flex flex-col gap-3" style={{ padding: 14 }}>
        <audio controls preload="none" src={`/api/prompts/${id}/audio?play=1`} style={{ width: "100%" }} />
        <div className="flex flex-wrap gap-2"><a className="btn btn-primary btn-sm" href={`/api/prompts/${id}/audio`}><Download size={14} /> Baixar narracao.mp3</a><a className="btn btn-glass btn-sm" href={`/api/prompts/${id}/download`}><Download size={14} /> Baixar .json</a></div>
        <p className="hint" style={{ margin: 0 }}>Mande os dois para o Claude e peça: “use este áudio como relógio do vídeo”. Ele transcreve com tempo por palavra e encaixa as cenas.</p>
      </div>}
      {pick === "custom" && <div className="co-block flex flex-col gap-3" style={{ padding: 14 }}>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-primary btn-sm" href={`/app/narracao?p=${slug}`}><Wand2 size={14} /> Gerar no ElevenLabs</Link>
          <a className="btn btn-glass btn-sm" href={`/api/prompts/${id}/script`}><FileText size={14} /> Baixar roteiro .txt</a>
        </div>
        <p className="hint" style={{ margin: 0 }}>O roteiro traz personagem, tom, as falas na ordem, emoção, pausas e o tempo de cada cena, para você gravar do seu jeito. No ElevenLabs as falas já vêm carregadas: é só escolher a voz.</p>
      </div>}
    </> : <p className="muted" style={{ margin: 0, fontSize: 14 }}>Libere o estilo para baixar a narração pronta ou o roteiro para gravar.</p>}
    {owner && <div className="flex flex-col gap-3" style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
      <strong style={{ fontSize: 14 }}>Você é o criador</strong>
      <p className="hint" style={{ margin: 0 }}>Com um .mp3 enviado, o prompt vira “narração pronta” e quem pegar baixa o áudio direto. Sem .mp3, fica “personalizada”. Para trocar as falas, abra a narração e clique em “Salvar falas no prompt”.</p>
      <input ref={file} type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-glass btn-sm" disabled={busy} onClick={() => file.current?.click()}>{busy ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}{hasAudio ? "Trocar o .mp3" : "Enviar meu .mp3"}</button>
        <Link className="btn btn-glass btn-sm" href={`/app/narracao?p=${slug}`}><Wand2 size={14} /> Editar falas / gerar</Link>
        {hasAudio && <button className="btn btn-danger btn-sm" disabled={busy} onClick={remove}><Trash2 size={14} /> Remover .mp3</button>}
      </div>
    </div>}
  </section>;
}
