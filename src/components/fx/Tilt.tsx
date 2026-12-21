"use client";
import { useRef, type CSSProperties, type ReactNode } from "react";

/** Inclina o conteúdo em 3D seguindo o cursor, com brilho. */
export function Tilt({ children, max = 10, className = "", style, glare = true }: { children: ReactNode; max?: number; className?: string; style?: CSSProperties; glare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current; if (!el) return; const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(1000px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateZ(0)`;
    el.style.setProperty("--gx", `${(x + .5) * 100}%`); el.style.setProperty("--gy", `${(y + .5) * 100}%`);
  }
  function leave() { if (ref.current) ref.current.style.transform = ""; }
  return <div ref={ref} className={`tilt ${className}`} style={{ position: "relative", ...style }} onPointerMove={move} onPointerLeave={leave}>
    {children}{glare && <span className="tilt-glare" />}
  </div>;
}
