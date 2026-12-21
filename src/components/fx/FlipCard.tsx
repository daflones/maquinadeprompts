"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

/** Cartão que vira: passa o mouse (desktop) ou toca (celular). */
export function FlipCard({ front, back, className = "", style }: { front: ReactNode; back: ReactNode; className?: string; style?: CSSProperties }) {
  const [on, setOn] = useState(false);
  return <div className={`flip ${on ? "on" : ""} ${className}`} style={style} onClick={() => setOn(!on)} role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOn(!on)} aria-pressed={on}>
    <div className="flip-in">
      <div className="flip-face flip-front">{front}<span className="flip-hint"><RefreshCw size={11} /> virar</span></div>
      <div className="flip-face flip-back">{back}</div>
    </div>
  </div>;
}
