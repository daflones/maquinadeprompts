import Link from "next/link";
import { AudioLines, Clock, Download, EyeOff, Lock, Play, Star, Unlock, User } from "lucide-react";
import { Cover } from "../ui/Cover";
import type { PromptRow } from "@/lib/data";
import { previewOf } from "@/lib/previews";

export function PromptCard({ p, owned, href, footer, origin, actions }: { p: PromptRow; owned?: boolean; href?: string; footer?: React.ReactNode; origin?: string; actions?: React.ReactNode }) {
  const media = previewOf(p);
  const clean = p.is_library && !!media.video;
  const hidden = !p.is_library && p.visibility === "private";
  return <article className="card prompt-card spot-ring" style={{ padding: 10, display: "flex", flexDirection: "column" }}>
    <div style={{ position: "relative" }}>
      <Link href={href ?? `/app/prompt/${p.slug}`} aria-label={p.title}><Cover palette={p.palette} title={p.title} number={p.is_library ? p.number : null} demo={p.demo} poster={media.poster} video={media.video} category={p.category} clean={clean} /></Link>
      {actions && <div style={{ position: "absolute", top: 10, right: 10, zIndex: 5, display: "flex", gap: 6 }}>{actions}</div>}
      {p.video_url && !p.is_library && !hidden && <span className="chip" style={{ position: "absolute", left: 10, bottom: 54, zIndex: 4, fontSize: 11, background: "rgba(0,0,0,.6)", pointerEvents: "none" }}><Play size={11} /> vídeo</span>}
      {hidden && <span className="chip" style={{ position: "absolute", left: 10, bottom: 54, zIndex: 4, fontSize: 11, background: "rgba(0,0,0,.6)" }}><EyeOff size={11} /> oculto</span>}
    </div>
    <div style={{ padding: "12px 6px 4px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
      {clean && <div><small className="mono muted" style={{ fontSize: 10.5 }}>{p.number != null && `MQ-${String(p.number).padStart(3, "0")} · `}{p.category}</small><h3 style={{ margin: "3px 0 0", fontSize: 16, fontWeight: 650, lineHeight: 1.2, letterSpacing: "-.01em" }}>{p.title}</h3></div>}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`pill-mode ${p.narration_mode === "ready" ? "ready" : "custom"}`} title={p.narration_mode === "ready" ? "Vem com narração pronta (.mp3)" : "Narração personalizada: gere no ElevenLabs ou grave com o roteiro"}>
          {p.narration_mode === "ready" ? <><AudioLines size={11} /> narração pronta</> : <><User size={11} /> personalizada</>}</span>
        {owned ? <span className="chip chip-ok" style={{ fontSize: 11, padding: "3px 8px" }}><Unlock size={11} /> {origin ?? "liberado"}</span> : p.is_library ? <span className="chip" style={{ fontSize: 11, padding: "3px 8px" }}><Lock size={11} /> bloqueado</span> : origin ? <span className="chip" style={{ fontSize: 11, padding: "3px 8px" }}>{origin}</span> : null}
      </div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--fg2)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.summary}</p>
      <div className="flex items-center gap-3 muted" style={{ fontSize: 12, marginTop: "auto" }}>
        {p.duration_s ? <span className="flex items-center gap-1"><Clock size={12} />{p.duration_s}s</span> : null}
        {p.rating_count > 0 && <span className="flex items-center gap-1"><Star size={12} style={{ color: "var(--accent2)" }} />{Number(p.rating_avg).toFixed(1)} ({p.rating_count})</span>}
        {!p.is_library && <span className="flex items-center gap-1"><Download size={12} />{p.grabs}</span>}
      </div>
      {footer}
    </div>
  </article>;
}
