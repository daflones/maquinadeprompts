"use client";
import { useEffect, useRef } from "react";
import { AudioLines, Braces, Sparkles } from "lucide-react";
import { Phone } from "./Phone";

type V = { src: string; poster?: string | null; title: string };
const POS = [
  { x: -92, y: 7, r: -12, z: -140 },
  { x: 0, y: 0, r: 0, z: 40 },
  { x: 92, y: 7, r: 12, z: -140 },
];

/** Leque de 3 celulares em 3D com vídeos reais, reagindo ao cursor. */
export function HeroFan({ videos }: { videos: V[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    const move = (e: PointerEvent) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; };
    const loop = () => {
      cx += (tx - cx) * .07; cy += (ty - cy) * .07;
      el.style.setProperty("--rx", `${(-cy * 10).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(cx * 16).toFixed(2)}deg`);
      el.style.setProperty("--fx", `${(cx * 26).toFixed(1)}px`);
      el.style.setProperty("--fy", `${(cy * 20).toFixed(1)}px`);
      raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", move, { passive: true }); raf = requestAnimationFrame(loop);
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="fan" aria-label="Exemplos de vídeos gerados">
    <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: "rotateX(var(--rx,0)) rotateY(var(--ry,0))", transition: "transform .1s linear" }}>
      {videos.slice(0, 3).map((v, i) => {
        const p = POS[i];
        return <div key={v.src} className="ph" style={{ zIndex: i === 1 ? 3 : 1, transform: `translate(-50%,-50%) translate3d(${p.x}%, ${p.y}%, ${p.z}px) rotate(${p.r}deg)`, filter: i === 1 ? "none" : "brightness(.72) saturate(.9)", animation: `fan-in 1.2s ${.5 + i * .12}s cubic-bezier(.2,1,.25,1) both` }}>
          <Phone src={v.src} poster={v.poster} sound={i === 1} eager={i === 1} />
        </div>;
      })}
    </div>
    <div className="l-float hide-sm" style={{ left: "2%", top: "16%", transform: "translate(var(--fx,0), var(--fy,0))", animation: "float-y 6s ease-in-out infinite" }}>
      <div className="flex items-center gap-2" style={{ color: "var(--accent2)", fontWeight: 600 }}><Braces size={14} /> molde.json</div>
      <pre className="mono" style={{ margin: "8px 0 0", color: "var(--fg2)", fontSize: 11, lineHeight: 1.55 }}>{`"cenas": 7,\n"legenda": "box palavra a palavra",\n"camera": "dolly + parallax"`}</pre>
    </div>
    <div className="l-float hide-sm" style={{ right: "0%", top: "30%", display: "flex", alignItems: "center", gap: 10, transform: "translate(calc(var(--fx,0) * -1), calc(var(--fy,0) * -1))", animation: "float-y 7s 1s ease-in-out infinite" }}>
      <span style={{ width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center", background: "rgba(52,211,153,.16)", color: "var(--ok)" }}><AudioLines size={16} /></span>
      <div><strong style={{ display: "block" }}>narracao.mp3</strong><span className="muted" style={{ fontSize: 11.5 }}>narração pronta · 0:21</span></div>
    </div>
    <div className="l-float hide-sm" style={{ left: "10%", bottom: "8%", display: "flex", alignItems: "center", gap: 8, transform: "translate(calc(var(--fx,0) * .6), calc(var(--fy,0) * .6))", animation: "float-y 5.5s .5s ease-in-out infinite" }}>
      <span style={{ width: 26, height: 26, borderRadius: 8, display: "grid", placeItems: "center", background: "rgba(255,106,26,.16)", color: "var(--accent2)" }}><Sparkles size={14} /></span>
      <span><strong>Sem assinatura</strong></span>
    </div>
    <div className="l-float hide-sm mono" style={{ right: "8%", bottom: "6%", fontSize: 11.5, transform: "translate(calc(var(--fx,0) * -.5), calc(var(--fy,0) * -.5))", animation: "float-y 6.5s 1.5s ease-in-out infinite" }}>
      <span style={{ color: "var(--ok)" }}>●</span> render 1080×1920 · <span style={{ color: "var(--accent2)" }}>-14 LUFS</span>
    </div>
  </div>;
}
