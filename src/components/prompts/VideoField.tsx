"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, Trash2, Upload, Video } from "lucide-react";
import { toast } from "../ui/toast";
import { deleteVideo, readVideo, uploadVideo, type PickedVideo } from "./video-upload";

function PickButton({ label, busy, onFile, className }: { label: string; busy: boolean; onFile: (f: File) => void; className: string }) {
  const input = useRef<HTMLInputElement>(null);
  return <>
    <input ref={input} type="file" accept="video/mp4,.mp4" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    <button type="button" className={className} disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 size={14} className="spin" /> : <Upload size={14} />} {label}</button>
  </>;
}

/** Campo do formulário: escolhe o MP4 antes de salvar. O envio acontece depois que o prompt existe. */
export function VideoField({ picked, current, poster, onPick, onClear, progress }: {
  picked: PickedVideo | null; current: string | null; poster?: string | null; onPick: (p: PickedVideo) => void; onClear: () => void; progress: number | null;
}) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [over, setOver] = useState(false);
  const url = picked?.url;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  async function take(f: File) {
    setBusy(true); setErr("");
    try { onPick(await readVideo(f)); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  const src = url ?? current; const sending = progress !== null;
  return <div className={`card card-pad flex flex-col gap-3${over ? " glow-border" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
    onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f && !busy && !sending) void take(f); }}>
    <strong className="flex items-center gap-2" style={{ fontSize: 14 }}><Video size={16} style={{ color: "var(--accent2)" }} /> Vídeo pronto (.mp4)</strong>
    {src && <video key={src} src={src} poster={url ? undefined : poster ?? undefined} controls muted playsInline preload="metadata" style={{ width: "100%", maxHeight: 360, borderRadius: 14, background: "#000" }} />}
    <p className="hint" style={{ margin: 0 }}>{src ? "É este vídeo que toca no card e na página do prompt." : "Mostre o resultado: o vídeo toca no card da comunidade e na página do prompt. Opcional, até 50 MB."}</p>
    {sending ? <div role="status"><div style={{ height: 6, borderRadius: 6, background: "rgba(255,255,255,.08)", overflow: "hidden" }}><div style={{ width: `${progress}%`, height: "100%", background: "linear-gradient(90deg,#ffb13d,#ff6a1a)", transition: "width .2s" }} /></div><p className="hint" style={{ marginBottom: 0 }}>Enviando o vídeo… {progress}%. Não feche esta página.</p></div>
      : <div className="flex flex-wrap gap-2">
        <PickButton className="btn btn-glass btn-sm" busy={busy} label={src ? "Trocar vídeo" : "Escolher vídeo"} onFile={(f) => void take(f)} />
        {src && <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}><Trash2 size={14} /> {picked && current ? "Desfazer" : "Remover"}</button>}
      </div>}
    {err && <p className="alert alert-error" role="alert" style={{ margin: 0 }}>{err}</p>}
  </div>;
}

/** Na página do prompt, o criador envia, troca ou remove o vídeo na hora. */
export function OwnerVideo({ id, has }: { id: string; has: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [pct, setPct] = useState<number | null>(null);
  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    try { await fn(); toast(ok); router.refresh(); } catch (e) { toast((e as Error).message); }
    setBusy(false); setPct(null);
  }
  const send = (f: File) => run(async () => { const p = await readVideo(f); URL.revokeObjectURL(p.url); await uploadVideo(id, p, setPct); }, "Vídeo no ar!");
  return <div className="flex flex-col gap-2">
    <div className="flex flex-wrap gap-2">
      <PickButton className={`btn btn-sm ${has ? "btn-glass" : "btn-primary"}`} busy={busy} label={pct !== null ? `Enviando ${pct}%` : has ? "Trocar vídeo" : "Enviar vídeo .mp4"} onFile={send} />
      {has && <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => { if (confirm("Remover o vídeo deste prompt?")) void run(() => deleteVideo(id), "Vídeo removido."); }}><Trash2 size={14} /> Remover</button>}
    </div>
    {!has && <p className="hint" style={{ margin: 0 }}>Quem abrir o prompt vê o resultado pronto. Até 50 MB.</p>}
  </div>;
}
