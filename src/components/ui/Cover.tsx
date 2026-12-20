import type { CSSProperties } from "react";

/** Capa animada gerada pela paleta do estilo (sem imagem): cada estilo tem a sua. */
export function Cover({ palette, title, number, demo, wide, small }: { palette: string[]; title: string; number?: number | null; demo?: string | null; wide?: boolean; small?: boolean }) {
  const [a = "#111", b = "#ff6a1a", c = "#ffb13d", d = "#8b5cf6"] = palette;
  const seed = [...(demo ?? title)].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const variant = seed % 5;
  const shapes: CSSProperties[] = [
    { width: "70%", height: "70%", left: "-10%", top: "-12%", background: `radial-gradient(circle, ${c}, transparent 65%)` },
    { width: "60%", height: "60%", right: "-14%", top: "30%", background: `radial-gradient(circle, ${d}, transparent 65%)` },
    { width: "50%", height: "50%", left: "20%", bottom: "-15%", background: `radial-gradient(circle, ${b}, transparent 60%)` },
  ];
  return <div className={`cover${wide ? " cover-wide" : ""}`} style={{ background: a }}>
    {shapes.map((s, i) => <span key={i} className={`c${i + 1} cover-anim`} style={{ ...s, animation: `drift ${9 + i * 3}s ease-in-out ${-i * 2}s infinite alternate` }} />)}
    {variant === 0 && <span style={{ position: "absolute", inset: 0, background: `repeating-conic-gradient(from 0deg at 50% 50%, ${b}22 0 10deg, transparent 10deg 24deg)` }} />}
    {variant === 1 && <span style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${b}30 1px, transparent 1px), linear-gradient(90deg, ${b}30 1px, transparent 1px)`, backgroundSize: "22px 22px" }} />}
    {variant === 2 && <span style={{ position: "absolute", left: "-10%", right: "-10%", top: "38%", height: "22%", background: b, transform: "rotate(-8deg)", opacity: .85, mixBlendMode: "screen" }} />}
    {variant === 3 && <span style={{ position: "absolute", left: "50%", top: "40%", width: "46%", aspectRatio: "1", translate: "-50% -50%", borderRadius: "50%", border: `3px solid ${c}`, boxShadow: `0 0 40px ${c}` }} />}
    {variant === 4 && <span style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${c}66 1.2px, transparent 1.6px)`, backgroundSize: "16px 16px" }} />}
    <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 45%, rgba(0,0,0,.65))" }} />
    {number != null && <span className="cover-num">MQ-{String(number).padStart(3, "0")}</span>}
    <span className="cover-title" style={small ? { fontSize: 15 } : undefined}>{title}</span>
  </div>;
}
