"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Volume2, VolumeX } from "lucide-react";

/** Celular com vídeo real: toca mudo quando entra na tela, pausa quando sai. */
export function Phone({ src, poster, className = "", style, sound = true, eager = false }: { src: string; poster?: string | null; className?: string; style?: CSSProperties; sound?: boolean; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: .25 });
    io.observe(v); return () => io.disconnect();
  }, []);
  const toggle = () => {
    const v = ref.current; if (!v) return;
    if (muted) document.querySelectorAll<HTMLVideoElement>("video[data-mq]").forEach((o) => { if (o !== v) o.muted = true; });
    v.muted = !muted; setMuted(!muted); if (v.paused) v.play().catch(() => {});
    window.dispatchEvent(new CustomEvent("mq-sound", { detail: v }));
  };
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent).detail !== ref.current) setMuted(true); };
    window.addEventListener("mq-sound", on); return () => window.removeEventListener("mq-sound", on);
  }, []);
  return <div className={`vphone ${className}`} style={style}>
    <div className="scr">
      <video data-mq ref={ref} src={src} poster={poster ?? undefined} muted={muted} loop playsInline preload={eager ? "auto" : "metadata"} />
      {sound && <button type="button" className="snd" onClick={toggle} aria-label={muted ? "Ligar som" : "Desligar som"}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button>}
    </div>
  </div>;
}
