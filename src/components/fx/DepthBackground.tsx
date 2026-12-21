"use client";
import { useEffect, useRef } from "react";

/** Fundo com profundidade: orbes em paralaxe com o cursor, chão em perspectiva, partículas e holofote que segue o mouse. */
export function DepthBackground({ variant = "landing", particles = 70 }: { variant?: "landing" | "app"; particles?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = root.current, c = cv.current; if (!el || !c) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let w = 0, h = 0, raf = 0, tx = 0, ty = 0, px = 0, py = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pts = Array.from({ length: particles }, () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8, s: Math.random() * 1.4 + .3, v: .02 + Math.random() * .05 }));
    const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); window.addEventListener("resize", size);
    const move = (e: PointerEvent) => { tx = e.clientX / window.innerWidth - .5; ty = e.clientY / window.innerHeight - .5; el.style.setProperty("--mx", `${e.clientX}px`); el.style.setProperty("--my", `${e.clientY}px`); };
    window.addEventListener("pointermove", move, { passive: true });
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      px += (tx - px) * .05; py += (ty - py) * .05;
      el.style.setProperty("--px", px.toFixed(3)); el.style.setProperty("--py", py.toFixed(3));
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        if (!reduce) p.y -= p.v * dt * p.z * .6; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const x = p.x * w - px * 50 * p.z, y = p.y * h - py * 40 * p.z;
        ctx.globalAlpha = .18 + p.z * .45; ctx.fillStyle = p.z > .75 ? "#ffcf9e" : "#c8c3ff";
        ctx.beginPath(); ctx.arc(x, y, p.s * p.z * 1.4, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); window.removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", vis); };
  }, [particles]);
  return <div ref={root} className={`depth ${variant}`} aria-hidden="true">
    <div className="orb a" /><div className="orb b" /><div className="orb c" />
    <div className="floor" /><canvas ref={cv} /><div className="spot" /><div className="vig" />
  </div>;
}
