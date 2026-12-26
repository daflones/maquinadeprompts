"use client";
import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Capa do estilo. Com poster/vídeo: mostra o quadro e toca o vídeo ao passar o mouse
 * (no celular, quando o card está na tela). Vídeo sem poster mostra o próprio primeiro quadro.
 * `clean`: quadro 9:16 inteiro, sem número nem título por cima (o texto do próprio vídeo fica legível).
 * Sem vídeo: pôster gerado pela paleta (cada estilo tem um desenho próprio).
 */
export function Cover({ palette, title, number, demo, wide, small, poster, video, category, clean }: {
  palette: string[]; title: string; number?: number | null; demo?: string | null; wide?: boolean; small?: boolean; poster?: string | null; video?: string | null; category?: string; clean?: boolean;
}) {
  const vref = useRef<HTMLVideoElement>(null);
  const [a = "#111", b = "#ff6a1a", c = "#ffb13d", d = "#8b5cf6"] = palette;
  const seed = [...(demo ?? title)].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const variant = seed % 6;
  const light = (() => { const h = a.replace("#", ""); const n = parseInt(h.length === 6 ? h : "111111", 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) > 160; })();
  const ink = light ? "#111" : "#fff";
  const shapes: CSSProperties[] = [
    { width: "80%", height: "80%", left: "-20%", top: "-18%", background: `radial-gradient(circle, ${c}, transparent 62%)` },
    { width: "70%", height: "70%", right: "-22%", top: "28%", background: `radial-gradient(circle, ${d}, transparent 62%)` },
    { width: "60%", height: "60%", left: "15%", bottom: "-22%", background: `radial-gradient(circle, ${b}, transparent 60%)` },
  ];
  useEffect(() => {
    const v = vref.current; if (!v || !window.matchMedia("(hover: none)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void v.play().catch(() => {}); else v.pause(); }, { threshold: .7 });
    io.observe(v); return () => io.disconnect();
  }, [video]);
  const play = () => { const v = vref.current; if (v) { v.currentTime = 0; void v.play().catch(() => {}); } };
  const stop = () => vref.current?.pause();
  return <div className={`cover${wide ? " cover-wide" : ""}${clean ? " cover-clean" : ""}`} style={{ background: a }} onMouseEnter={video ? play : undefined} onMouseLeave={video ? stop : undefined}>
    {poster || video ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {poster && <img src={poster} alt="" className="cover-video" style={{ zIndex: 1 }} loading="lazy" />}
      {video && <video ref={vref} src={video} muted loop playsInline preload={poster ? "none" : "metadata"} className="cover-video" />}
    </> : <>
      {shapes.map((s, i) => <span key={i} className={`c${i + 1} cover-anim`} style={{ ...s, filter: "blur(18px)", animation: `drift ${9 + i * 3}s ease-in-out ${-i * 2}s infinite alternate` }} />)}
      {variant === 0 && <span style={{ position: "absolute", inset: "-30%", background: `repeating-conic-gradient(from 0deg at 50% 50%, ${b}26 0 7deg, transparent 7deg 18deg)` }} />}
      {variant === 1 && <span style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${b}2e 1px, transparent 1px), linear-gradient(90deg, ${b}2e 1px, transparent 1px)`, backgroundSize: "18px 18px", maskImage: "radial-gradient(circle at 50% 40%, #000, transparent 75%)" }} />}
      {variant === 2 && <><span style={{ position: "absolute", left: "-20%", right: "-20%", top: "34%", height: "16%", background: b, transform: "rotate(-9deg)", boxShadow: `0 0 40px ${b}` }} /><span style={{ position: "absolute", left: "-20%", right: "-20%", top: "53%", height: "5%", background: c, transform: "rotate(-9deg)", opacity: .8 }} /></>}
      {variant === 3 && [0, 1, 2].map((k) => <span key={k} style={{ position: "absolute", left: "50%", top: "40%", width: `${34 + k * 20}%`, aspectRatio: "1", translate: "-50% -50%", borderRadius: "50%", border: `${3 - k}px solid ${k ? d : c}`, opacity: 1 - k * .28, boxShadow: k ? "none" : `0 0 40px ${c}` }} />)}
      {variant === 4 && <span style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${c}77 1.2px, transparent 1.7px)`, backgroundSize: "14px 14px", maskImage: "linear-gradient(160deg, #000, transparent 70%)" }} />}
      {variant === 5 && <span style={{ position: "absolute", inset: "12% 18% 30%", borderRadius: 18, background: `linear-gradient(160deg, ${b}, ${d})`, boxShadow: `0 20px 50px ${b}66`, transform: "rotate(-6deg)" }} />}
      {number != null && <span aria-hidden="true" style={{ position: "absolute", right: "-4%", top: "18%", fontSize: small ? 70 : 110, fontWeight: 800, letterSpacing: "-.06em", lineHeight: 1, color: "transparent", WebkitTextStroke: `1.5px ${ink}33`, fontFamily: "var(--font-heading)" }}>{String(number).padStart(3, "0")}</span>}
      <span style={{ position: "absolute", inset: 0, opacity: .22, mixBlendMode: "overlay", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
    </>}
    {!clean && <><span style={{ position: "absolute", left: 10, right: 10, top: 8, height: 2, borderRadius: 2, background: "rgba(255,255,255,.25)", zIndex: 3, overflow: "hidden" }}><span style={{ display: "block", width: `${30 + (seed % 50)}%`, height: "100%", background: "#fff" }} /></span>
    <span style={{ position: "absolute", inset: 0, zIndex: 2, background: "linear-gradient(180deg, rgba(0,0,0,.25), transparent 25%, transparent 50%, rgba(0,0,0,.72))" }} />
    {number != null && <span className="cover-num" style={{ top: 16 }}>MQ-{String(number).padStart(3, "0")}</span>}
    <span className="cover-title" style={small ? { fontSize: 15 } : undefined}>{category && !small && <small style={{ display: "block", fontSize: 10.5, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", opacity: .75, marginBottom: 5 }}>{category}</small>}{title}</span></>}
  </div>;
}
