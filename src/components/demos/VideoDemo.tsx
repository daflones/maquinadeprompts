"use client";
/* Vídeos de exemplo feitos 100% em código (o mesmo princípio dos JSONs do acervo:
   cada quadro é função do tempo t). Rodam ao vivo dentro do celular da landing. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo5 = (x: number) => 1 - Math.pow(1 - clamp(x), 5);
const back = (x: number) => { const c = 1.7, k = clamp(x) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

type Cap = [number, number, string, boolean?];
function Captions({ t, caps, color = "#fff", hl = "#ffb13d", font, top = 70 }: { t: number; caps: Cap[]; color?: string; hl?: string; font?: string; top?: number }) {
  const cur = caps.find(([a, b]) => t >= a && t < b);
  if (!cur) return null;
  const k = eo5(seg(t, cur[0], cur[0] + 0.14));
  return <div className="vcap" style={{ top: `${top}%`, color: cur[3] ? hl : color, fontFamily: font, transform: `scale(${lerp(0.82, 1, k)})`, opacity: k }}>{cur[2]}</div>;
}

import { DEMOS, type DemoKind } from "./list";
export { DEMOS, type DemoKind };
const DUR = 8;

function Food({ t }: { t: number }) {
  const bob = Math.sin(t * 2.2) * 2;
  const split = seg(t, 2.6, 3.4) - seg(t, 4.6, 5.0);
  const L = (i: number) => (i - 2) * split * 7;
  const stamp = back(seg(t, 5.2, 5.6));
  return <>
    <div className="vframe" style={{ background: "radial-gradient(circle at 50% 42%, #ff3b2f, #b3120f 70%)" }} />
    <div className="vframe" style={{ background: "repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,214,10,.16) 0 8deg, transparent 8deg 22deg)", transform: `rotate(${t * 12}deg) scale(1.6)` }} />
    <div style={{ position: "absolute", top: "26%", width: "100%", textAlign: "center", fontFamily: "Impact, var(--font-heading)", fontWeight: 900, fontSize: "26cqi", color: "#ffd60a", letterSpacing: "-.04em", opacity: eo5(seg(t, 0.2, 0.8)) * 0.95, transform: `scale(${lerp(1.3, 1, eo5(seg(t, 0.2, 0.9)))})` }}>SUCULENTO</div>
    <div style={{ position: "absolute", left: "22%", width: "56%", top: "30%", transform: `translateY(${bob + lerp(40, 0, eo5(seg(t, 0, .7)))}cqi) rotate(${Math.sin(t) * 4}deg)`, filter: "drop-shadow(0 6cqi 6cqi rgba(80,0,0,.5))" }}>
      {[["#f3a64a", "55% 55% 14% 14% / 70% 70% 30% 30%", 13], ["#3fa34d", "40%", 4], ["#ffc93c", "6%", 4], ["#5a2a14", "30%", 9], ["#e85d2a", "6%", 3], ["#e7973b", "14% 14% 40% 40%", 8]].map(([c, r, h], i) =>
        <div key={i} style={{ height: `${h}cqi`, background: c as string, borderRadius: r as string, marginTop: i ? "-1cqi" : 0, transform: `translateY(${L(i)}cqi)`, boxShadow: "inset 0 -1cqi 2cqi rgba(0,0,0,.25)" }} />)}
    </div>
    <div style={{ position: "absolute", right: "8%", top: "52%", width: "30cqi", height: "30cqi", borderRadius: "50%", background: "#ffd60a", color: "#3a0a0a", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "8cqi", lineHeight: .9, textAlign: "center", transform: `scale(${stamp}) rotate(${-14 + (1 - stamp) * 40}deg)`, boxShadow: "0 3cqi 6cqi rgba(0,0,0,.35)" }}><span><small style={{ fontSize: "4cqi" }}>R$</small><br />29</span></div>
    <Captions t={t} caps={[[0, .9, "Bateu"], [.9, 1.6, "aquela", true], [1.6, 2.5, "fome?"], [2.6, 3.4, "camada"], [3.4, 4.4, "por camada", true], [5.2, 6.4, "por R$ 29", true], [6.6, 8, "pede no link"]]} hl="#ffd60a" />
  </>;
}

function Kinetic({ t }: { t: number }) {
  const inv = t > 4 && t < 5.6;
  const words: [number, string, number][] = [[0.1, "PARE", 30], [0.6, "DE", 30], [1.0, "FAZER", 26], [1.5, "O BÁSICO", 18]];
  return <>
    <div className="vframe" style={{ background: inv ? "#00ff66" : "#0d0d0d", transition: "none" }} />
    <div className="vframe" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px)", backgroundSize: "100% 8cqi" }} />
    {t < 3.8 && words.map(([a, w, s], i) => {
      const k = back(seg(t, a, a + .3));
      return <div key={i} style={{ position: "absolute", left: "7%", top: `${18 + i * 14}%`, fontWeight: 900, fontSize: `${s}cqi`, letterSpacing: "-.05em", color: i === 3 ? "#00ff66" : "#fff", transform: `translateX(${lerp(-60, 0, k)}cqi) skewX(${lerp(-12, 0, k)}deg)`, opacity: clamp(k * 2), lineHeight: .9, textDecoration: i === 3 && t > 2.4 ? "line-through 2cqi #ff00a8" : "none" }}>{w}</div>;
    })}
    {t >= 3.8 && t < 5.8 && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontWeight: 900, fontSize: "24cqi", letterSpacing: "-.06em", color: inv ? "#000" : "#fff", transform: `scale(${lerp(1.6, 1, eo5(seg(t, 3.8, 4.2)))})`, textAlign: "center", lineHeight: .85 }}>ATÉ<br />AGORA</div>}
    {t >= 5.8 && <div style={{ position: "absolute", left: "7%", right: "7%", top: "30%" }}>
      {["1  ritmo", "2  contraste", "3  intenção"].map((w, i) => { const k = eo5(seg(t, 5.9 + i * .35, 6.3 + i * .35)); return <div key={w} style={{ fontWeight: 800, fontSize: "11cqi", margin: "2cqi 0", opacity: k, transform: `translateY(${(1 - k) * 8}cqi)`, color: i === 2 ? "#00ff66" : "#fff" }}>{w}</div>; })}
    </div>}
    <div style={{ position: "absolute", top: "9%", left: "7%", fontFamily: "var(--font-mono)", fontSize: "3.4cqi", color: "#888" }}>{`0${Math.min(3, Math.floor(t / 2.7) + 1)}/03`}</div>
    <Captions t={t} caps={[[0, 1.4, "pare de fazer"], [1.4, 2.6, "o básico", true], [3.8, 5.6, "até agora", true], [5.8, 8, "3 regras"]]} hl="#00ff66" top={82} />
  </>;
}

function Noir({ t }: { t: number }) {
  const lb = eo5(seg(t, 0, .8));
  const flick = (Math.sin(t * 37) > .7 && t < 4.4) ? .25 : 1;
  return <>
    <div className="vframe" style={{ background: "radial-gradient(ellipse at 50% 80%, #2a2a2a, #050505 70%)" }} />
    <div className="vframe" style={{ backgroundImage: "repeating-linear-gradient(100deg, rgba(255,255,255,.14) 0 1px, transparent 1px 22px)", backgroundPositionY: `${t * 900}px`, opacity: .55 }} />
    <div style={{ position: "absolute", left: "50%", top: "36%", width: "28cqi", height: "56cqi", translate: "-50% 0", background: "linear-gradient(#111, #000)", borderRadius: "40% 40% 8% 8%", boxShadow: "0 0 18cqi rgba(227,18,44,.25)", transform: `scale(${lerp(1.06, 1, t / DUR)})` }}>
      <div style={{ position: "absolute", top: "-8cqi", left: "-6cqi", right: "-6cqi", height: "10cqi", background: "#0a0a0a", borderRadius: "50%" }} />
    </div>
    <div style={{ position: "absolute", top: "18%", width: "100%", textAlign: "center", fontFamily: "var(--font-serif)", fontSize: "13cqi", color: "#e3122c", textShadow: "0 0 4cqi #e3122c, 0 0 12cqi #e3122c", opacity: eo5(seg(t, 1, 1.6)) * flick, letterSpacing: ".04em" }}>NOIR</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: `${lb * 13}%`, background: "#000", zIndex: 3 }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${lb * 13}%`, background: "#000", zIndex: 3 }} />
    {t > 6 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: Math.max(0, 1 - (t - 6) * 6), zIndex: 4 }} />}
    <Captions t={t} caps={[[.6, 2.2, "ninguém sai"], [2.2, 3.6, "dessa cidade"], [3.6, 5.6, "sem pagar o preço", true], [6.1, 8, "EM BREVE"]]} hl="#e3122c" font="var(--font-serif)" top={72} />
  </>;
}

function Dashboard({ t }: { t: number }) {
  const draw = eo5(seg(t, 1.2, 3.4));
  const pts = [80, 72, 76, 58, 62, 40, 44, 22, 26, 10];
  const d = pts.map((y, i) => `${i ? "L" : "M"}${i * 11},${y}`).join(" ");
  const n = Math.round(lerp(0, 12840, eo5(seg(t, 3.4, 5.2))));
  return <>
    <div className="vframe" style={{ background: "radial-gradient(circle at 20% 10%, #2a1d63, #0b0f19 60%)" }} />
    <div style={{ position: "absolute", left: "7%", right: "7%", top: "16%", display: "grid", gap: "3cqi" }}>
      {[0, 1].map((i) => { const k = back(seg(t, .2 + i * .2, .7 + i * .2)); return <div key={i} style={{ padding: "4cqi", borderRadius: "5cqi", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", backdropFilter: "blur(8px)", transform: `translateY(${(1 - k) * 20}cqi)`, opacity: clamp(k) }}>
        {i === 0 ? <><div style={{ fontSize: "3.4cqi", color: "#94a3b8" }}>Receita do mês</div><div style={{ fontSize: "11cqi", fontWeight: 700, letterSpacing: "-.04em" }}>R$ {n.toLocaleString("pt-BR")}</div>
          <svg viewBox="0 0 100 90" style={{ width: "100%", height: "26cqi" }}><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7c5cff" stopOpacity=".5" /><stop offset="1" stopColor="#7c5cff" stopOpacity="0" /></linearGradient></defs>
            <path d={`${d} L99,90 L0,90 Z`} fill="url(#g)" opacity={draw} /><path d={d} fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="200" strokeDashoffset={200 - draw * 200} strokeLinecap="round" /></svg></>
          : <div style={{ display: "flex", gap: "3cqi" }}>{["Leads", "Vendas", "ROI"].map((l, j) => <div key={l} style={{ flex: 1 }}><div style={{ fontSize: "3cqi", color: "#94a3b8" }}>{l}</div><div style={{ fontSize: "6.4cqi", fontWeight: 700 }}>{Math.round(lerp(0, [482, 96, 312][j], eo5(seg(t, 1.5, 3))))}{j === 2 ? "%" : ""}</div></div>)}</div>}
      </div>; })}
    </div>
    <div style={{ position: "absolute", left: `${lerp(20, 62, eo5(seg(t, 4.8, 5.6)))}%`, top: `${lerp(70, 40, eo5(seg(t, 4.8, 5.6)))}%`, width: "6cqi", height: "6cqi", borderLeft: "3cqi solid transparent", zIndex: 5 }}>
      <svg viewBox="0 0 24 24" width="100%" height="100%" style={{ width: "7cqi", height: "7cqi" }}><path d="M3 2l17 9-7 2-3 7z" fill="#fff" stroke="#000" strokeWidth="1" /></svg>
    </div>
    {t > 5.7 && <div style={{ position: "absolute", left: "12%", right: "12%", top: "58%", padding: "3cqi 4cqi", borderRadius: "4cqi", background: "#16a34a", fontWeight: 700, fontSize: "4.4cqi", transform: `scale(${back(seg(t, 5.7, 6.1))})`, textAlign: "center" }}>✓ Relatório enviado</div>}
    <Captions t={t} caps={[[0, 1.4, "esse painel"], [1.4, 3.2, "faz o trabalho"], [3.2, 5.2, "de uma equipe", true], [5.7, 8, "em segundos", true]]} hl="#22d3ee" top={76} />
  </>;
}

function Synth({ t }: { t: number }) {
  return <>
    <div className="vframe" style={{ background: "linear-gradient(#1a0033 0%, #2d00f7 45%, #f20089 62%, #1a0033 62.2%)" }} />
    <div style={{ position: "absolute", left: "50%", top: "30%", width: "62cqi", height: "62cqi", translate: "-50% 0", borderRadius: "50%", background: "linear-gradient(#ffb600, #f20089)", WebkitMask: "repeating-linear-gradient(#000 0 7%, transparent 7% 9%)", mask: "repeating-linear-gradient(#000 0 7%, transparent 7% 9%)", boxShadow: "0 0 20cqi #f20089", transform: `scale(${1 + Math.sin(t * 6.28) * .02})` }} />
    <div style={{ position: "absolute", left: "-50%", right: "-50%", top: "62%", bottom: "-40%", perspective: "60cqi", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: "rotateX(72deg)", transformOrigin: "top", backgroundImage: "linear-gradient(#00f5ff 2px, transparent 2px), linear-gradient(90deg, #00f5ff 2px, transparent 2px)", backgroundSize: "10cqi 10cqi", backgroundPositionY: `${(t * 40) % 100}cqi`, boxShadow: "inset 0 0 20cqi #1a0033" }} />
    </div>
    <div style={{ position: "absolute", top: "13%", width: "100%", textAlign: "center", fontWeight: 900, fontStyle: "italic", fontSize: "15cqi", letterSpacing: "-.03em", background: "linear-gradient(#fff 0%, #a0e9ff 48%, #3a0ca3 52%, #ff9ef5 100%)", WebkitBackgroundClip: "text", color: "transparent", filter: "drop-shadow(0 0 3cqi #f20089)", transform: `translateY(${lerp(-30, 0, back(seg(t, .2, .9)))}cqi)` }}>OUTRUN</div>
    <Captions t={t} caps={[[.4, 2.2, "acelera"], [2.2, 4.4, "que os anos 80", true], [4.4, 6.4, "voltaram"], [6.4, 8, "comenta 80", true]]} hl="#ffb600" top={80} />
  </>;
}

function Board({ t }: { t: number }) {
  const step = Math.min(5, Math.floor(t / 1.25));
  const p = seg(t % 1.25, 0, .5);
  const hop = Math.sin(p * Math.PI) * 6;
  const cells = Array.from({ length: 6 }, (_, i) => i);
  const pos = (i: number) => ({ x: 18 + i * 12, y: 64 - i * 7 });
  const from = pos(step), to = pos(Math.min(5, step + 1));
  const cx = step >= 5 ? from.x : lerp(from.x, to.x, eo5(p)), cy = step >= 5 ? from.y : lerp(from.y, to.y, eo5(p));
  return <>
    <div className="vframe" style={{ background: "linear-gradient(#8ecae6, #2b2d42)" }} />
    {cells.map((i) => { const c = pos(i); return <div key={i} style={{ position: "absolute", left: `${c.x - 7}%`, top: `${c.y}%`, width: "16cqi", height: "9cqi", background: i <= step ? "#ffb703" : "#fb8500", transform: "skewY(-30deg)", borderRadius: "1.5cqi", boxShadow: "0 3cqi 0 #9c4a00", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "4cqi", color: "#2b2d42" }}>{6 - i}</div>; })}
    <div style={{ position: "absolute", left: `${cx - 3}%`, top: `${cy - 12 - hop}%`, width: "9cqi", height: "13cqi", zIndex: 3 }}>
      <div style={{ width: "9cqi", height: "7cqi", background: "#ffe0b5", borderRadius: "1cqi", boxShadow: "inset -1.5cqi 0 rgba(0,0,0,.15)" }} />
      <div style={{ width: "9cqi", height: "6cqi", background: "#219ebc", borderRadius: "1cqi", boxShadow: "inset -1.5cqi 0 rgba(0,0,0,.2)" }} />
    </div>
    <div style={{ position: "absolute", right: "6%", top: "12%", padding: "3cqi", borderRadius: "3cqi", background: "rgba(0,0,0,.35)", fontSize: "3.6cqi", lineHeight: 1.6 }}>
      {["site", "agenda", "pix", "anúncio"].map((x, i) => <div key={x} style={{ opacity: i < step ? 1 : .45 }}>{i < step ? "☑" : "☐"} {x}</div>)}
    </div>
    <div style={{ position: "absolute", left: "7%", top: "12%", fontFamily: "'Press Start 2P', var(--font-mono)", fontWeight: 900, fontSize: "14cqi", color: "#fff", textShadow: "0 1cqi 0 #000" }}>{6 - step}</div>
    <Captions t={t} caps={[[0, 2, "o mínimo"], [2, 4.2, "pra não ficar", true], [4.2, 6.2, "pra trás"], [6.2, 8, "comenta MAPA", true]]} hl="#ffb703" top={80} />
  </>;
}

function Perfume({ t }: { t: number }) {
  const rise = eo5(seg(t, .3, 2));
  return <>
    <div className="vframe" style={{ background: "radial-gradient(circle at 50% 45%, #5b3a26, #160d0a 70%)" }} />
    {Array.from({ length: 26 }, (_, i) => { const x = (i * 37) % 100, sp = 4 + (i % 5); const y = 100 - ((t * sp * 6 + i * 13) % 110); return <i key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: `${.6 + (i % 3) * .5}cqi`, height: `${.6 + (i % 3) * .5}cqi`, borderRadius: "50%", background: "#f2c879", opacity: .25 + (i % 4) * .15, boxShadow: "0 0 2cqi #f2a65a" }} />; })}
    <div style={{ position: "absolute", left: "50%", top: "30%", translate: "-50% 0", transform: `translateY(${(1 - rise) * 18}cqi) rotate(${Math.sin(t * .8) * 2}deg)`, opacity: rise }}>
      <div style={{ width: "10cqi", height: "7cqi", margin: "0 auto", background: "linear-gradient(90deg,#8a6a3a,#e8c98a,#8a6a3a)", borderRadius: "1cqi" }} />
      <div style={{ width: "34cqi", height: "38cqi", borderRadius: "5cqi", background: "linear-gradient(120deg, rgba(255,229,180,.85), rgba(242,166,90,.75) 50%, rgba(127,85,57,.9))", boxShadow: "inset 0 0 6cqi rgba(255,255,255,.35), 0 8cqi 12cqi rgba(0,0,0,.5)", display: "grid", placeItems: "center" }}>
        <span style={{ fontFamily: "var(--font-serif)", fontSize: "6cqi", color: "#3b2416", letterSpacing: ".2em" }}>ÂMBAR</span>
      </div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: "16%", textAlign: "center", fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: "8cqi", color: "#ffe5b4", opacity: eo5(seg(t, 2.4, 3.6)) - seg(t, 6.6, 7.4) }}>o que fica no ar</div>
    <Captions t={t} caps={[[.4, 2.4, "sinta antes"], [2.4, 4, "de ver", true], [4.4, 6.4, "âmbar, nº 7"], [6.6, 8, "descubra no link"]]} color="#ffe5b4" hl="#f2a65a" font="var(--font-serif)" top={76} />
  </>;
}

function Chapters({ t }: { t: number }) {
  const n = 5 - Math.min(4, Math.floor(t / 1.6));
  const local = (t % 1.6) / 1.6;
  const icons = ["M4 12h16M12 4v16", "M5 12l5 5L20 7", "M12 3l9 18H3z", "M4 4h16v16H4z", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"];
  return <>
    <div className="vframe" style={{ background: "#0a0a0a" }} />
    <div style={{ position: "absolute", top: "14%", width: "100%", textAlign: "center", fontWeight: 800, fontSize: "40cqi", letterSpacing: "-.06em", color: "#fff", opacity: .08 + eo5(local * 3) * .9, transform: `scale(${lerp(1.2, 1, eo5(local * 3))})` }}>{n}</div>
    <svg viewBox="0 0 24 24" style={{ position: "absolute", left: "35%", top: "34%", width: "30cqi", height: "30cqi", filter: "drop-shadow(0 0 3cqi #7cfc00)" }}>
      <path d={icons[5 - n]} fill="none" stroke="#7cfc00" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="80" strokeDashoffset={80 - eo5(local * 2) * 80} />
    </svg>
    <div style={{ position: "absolute", left: "6%", right: "6%", bottom: "9%", display: "flex", gap: "1.5cqi" }}>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ flex: 1, height: "1.4cqi", borderRadius: 9, background: "rgba(255,255,255,.18)", overflow: "hidden" }}><div style={{ height: "100%", width: `${clamp((t - i * 1.6) / 1.6) * 100}%`, background: "#7cfc00" }} /></div>)}
    </div>
    <Captions t={t} caps={[[0, 1.6, "cinco:", true], [1.6, 3.2, "quatro:", true], [3.2, 4.8, "três:", true], [4.8, 6.4, "dois:", true], [6.4, 8, "e o número um", true]]} hl="#7cfc00" top={66} />
  </>;
}

function Beat({ t }: { t: number }) {
  const beat = (t * 128 / 60) % 1;
  const kick = Math.pow(1 - beat, 4);
  const drop = t > 4;
  return <>
    <div className="vframe" style={{ background: drop ? "#000" : "#0d0221", transform: `scale(${1 + kick * .04})` }} />
    {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: "50%", top: "42%", width: `${40 + i * 22 + kick * 10}cqi`, height: `${40 + i * 22 + kick * 10}cqi`, translate: "-50% -50%", borderRadius: i === 1 ? "30%" : "50%", border: `${1 + kick * 1.5}cqi solid ${["#ff006e", "#8338ec", "#3a86ff"][i]}`, transform: `rotate(${t * (20 + i * 15) * (i % 2 ? -1 : 1)}deg)`, opacity: .9 - i * .2, boxShadow: `0 0 ${4 + kick * 8}cqi ${["#ff006e", "#8338ec", "#3a86ff"][i]}` }} />)}
    <div style={{ position: "absolute", left: "8%", right: "8%", bottom: "26%", height: "12cqi", display: "flex", alignItems: "flex-end", gap: "1cqi" }}>
      {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ flex: 1, height: `${20 + Math.abs(Math.sin(i * 1.7 + t * 9)) * 80 * (.4 + kick * .6)}%`, background: "#fff", borderRadius: 9, opacity: .8 }} />)}
    </div>
    <div style={{ position: "absolute", top: "38%", width: "100%", textAlign: "center", fontWeight: 900, fontSize: `${drop ? 17 : 11}cqi`, letterSpacing: "-.05em", transform: `scale(${1 + kick * .12})` }}>{drop ? "DROP" : "3 · 2 · 1"}</div>
    <Captions t={t} caps={[[0, 2, "aumenta"], [2, 4, "o volume", true], [4, 6, "agora sim", true], [6, 8, "comenta BEAT"]]} hl="#ff006e" top={78} />
  </>;
}

const MAP: Record<DemoKind, (p: { t: number }) => ReactNode> = { foodhero: Food, kinetic: Kinetic, noir: Noir, dashboard: Dashboard, synthwave: Synth, board: Board, perfume: Perfume, chapters: Chapters, beatdrop: Beat };

export function VideoDemo({ kind, playing = true, className, style, videoUrl, poster }: { kind?: DemoKind | null; playing?: boolean; className?: string; style?: CSSProperties; videoUrl?: string | null; poster?: string | null }) {
  const [t, setT] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: .2 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !visible || videoUrl) return;
    let raf = 0; const start = performance.now() - t * 1000;
    const loop = (now: number) => { setT(((now - start) / 1000) % DUR); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, visible, videoUrl]);
  const Comp = kind ? MAP[kind] : null;
  return <div ref={ref} className={`phone ${className ?? ""}`} style={style}>
    <div className="phone-screen">
      <div className="phone-notch" />
      {videoUrl ? <video src={videoUrl} poster={poster ?? undefined} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : Comp ? <Comp t={t} /> : null}
      {!videoUrl && <><div className="vui"><i /><i /><i /></div><div className="vprog" style={{ width: `${(t / DUR) * 100}%` }} /></>}
    </div>
  </div>;
}
