"use client";
import { useEffect, useState } from "react";

const MARK = <svg width="46" height="46" viewBox="0 0 24 24" fill="none"><path d="M4 18V6l5 6 3-4 3 4 5-6v12" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/**
 * Abertura animada. kind="landing": uma vez por sessão, ao abrir o site.
 * kind="login": só logo depois de entrar (o formulário marca sessionStorage "mq_intro").
 */
export function Intro({ kind, name }: { kind: "landing" | "login"; name?: string }) {
  const [state, setState] = useState<"off" | "on" | "out">("off");
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (kind === "landing") { if (sessionStorage.getItem("mq_seen_landing")) return; sessionStorage.setItem("mq_seen_landing", "1"); }
    else { if (!sessionStorage.getItem("mq_intro")) return; sessionStorage.removeItem("mq_intro"); }
    if (reduce) return;
    setState("on");
    const total = kind === "landing" ? 2100 : 1900;
    const a = setTimeout(() => setState("out"), total), b = setTimeout(() => setState("off"), total + 900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [kind]);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (state !== "on" || kind !== "landing") return; const t0 = performance.now(); let raf = 0;
    const f = (t: number) => { const p = Math.min(1, (t - t0 - 300) / 1500); setN(Math.max(0, Math.round(100 * (1 - Math.pow(1 - p, 3))))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [state, kind]);
  if (state === "off") return null;
  const first = (name ?? "").trim().split(/\s+/)[0];
  const word = kind === "landing" ? ["Máquina", " ", "de", " ", "Prompts"] : [first ? `Bem-vindo de volta, ${first}` : "Bem-vindo de volta"];
  return <div className={`intro${state === "out" ? " out" : ""}`} aria-hidden="true" onClick={() => setState("out")}>
    <div className="i-grid" /><div className="i-scan" />
    <div className="i-core">
      <div className="i-mark">{MARK}</div>
      <div className="i-word">{kind === "landing"
        ? word.map((w, i) => <span key={i} className={i === 2 ? "serif" : ""} style={{ animationDelay: `${.35 + i * .08}s`, whiteSpace: "pre" }}>{w}</span>)
        : <span style={{ animationDelay: ".35s" }}>{word[0]}<span className="serif" style={{ opacity: 1, transform: "none", animation: "none", color: "var(--accent2)" }}>.</span></span>}</div>
      {kind === "landing" ? <><div className="i-bar"><i /></div><div className="i-count">CARREGANDO ESTILOS · {String(n).padStart(3, "0")}%</div></>
        : <div className="i-sub">Ligando a máquina…</div>}
    </div>
  </div>;
}
