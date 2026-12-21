"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Passos à esquerda; o palco grudado à direita troca conforme o passo visível. */
export function StickySteps({ steps }: { steps: { tag: string; title: string; text: string; stage: ReactNode }[] }) {
  const [on, setOn] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i));
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  return <div className="sticky-steps">
    <div style={{ display: "grid", gap: 14 }}>
      {steps.map((s, i) => <div key={i} ref={(el) => { refs.current[i] = el; }} data-i={i} className={`st-item${on === i ? " on" : ""}`} onMouseEnter={() => setOn(i)}>
        <span className="mono" style={{ fontSize: 12, color: "var(--accent2)" }}>{s.tag}</span>
        <h3 style={{ fontSize: "clamp(22px,2.4vw,30px)", letterSpacing: "-.03em", margin: "10px 0 10px" }}>{s.title}</h3>
        <p style={{ color: "var(--fg2)", fontSize: 15, lineHeight: 1.7, margin: 0 }}>{s.text}</p>
        <div className="show-sm" style={{ marginTop: 18 }}>{s.stage}</div>
      </div>)}
    </div>
    <div className="stage hide-sm">
      <div className="onb-stage" style={{ minHeight: 460 }}>
        {steps.map((s, i) => <div key={i} style={{ position: "absolute", inset: 0, opacity: on === i ? 1 : 0, transform: on === i ? "none" : "translateY(14px) scale(.98)", transition: "opacity .5s, transform .6s cubic-bezier(.2,1,.25,1)", pointerEvents: on === i ? "auto" : "none" }}>{s.stage}</div>)}
      </div>
    </div>
  </div>;
}
