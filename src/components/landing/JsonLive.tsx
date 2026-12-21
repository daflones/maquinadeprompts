"use client";
import { useEffect, useRef, useState } from "react";

/** JSON sendo "digitado" quando entra na tela, com realce de sintaxe. */
export function JsonLive({ text, speed = 9 }: { text: string; speed?: number }) {
  const ref = useRef<HTMLPreElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return; }
    let t: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || t) return;
      t = setInterval(() => setN((v) => { if (v >= text.length) { clearInterval(t); return v; } return v + speed; }), 16);
    }, { threshold: .3 });
    io.observe(el); return () => { io.disconnect(); if (t) clearInterval(t); };
  }, [text, speed]);
  const shown = text.slice(0, n);
  const html = shown.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))
    .replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/:\s*("(?:[^"\\]|\\.)*")/g, (m, s) => m.replace(s, `<span class="s">${s}</span>`))
    .replace(/([:\[,]\s*)(-?\d+(?:\.\d+)?)/g, '$1<span class="n">$2</span>');
  return <pre ref={ref} className="json-live" aria-label="Exemplo de JSON"><span dangerouslySetInnerHTML={{ __html: html }} />{n < text.length && <span className="typing" />}</pre>;
}
