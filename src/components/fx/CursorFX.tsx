"use client";
import { useEffect } from "react";

/** Liga o holofote do cursor em qualquer .card / .spot-card / .spot-ring (variáveis --sx/--sy). Um listener só. */
export function CursorFX() {
  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) return;
    let el: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const t = (e.target as HTMLElement)?.closest?.(".card, .spot-card, .spot-ring, .plan-card, .price-card") as HTMLElement | null;
      if (t !== el) el = t;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", `${e.clientX - r.left}px`); el.style.setProperty("--sy", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return null;
}
