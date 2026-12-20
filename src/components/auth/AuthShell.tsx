import type { ReactNode } from "react";
import { Logo } from "../ui/Logo";
import { VideoDemo } from "../demos/VideoDemo";

export function AuthShell({ title, sub, children }: { title: ReactNode; sub: string; children: ReactNode }) {
  return <main className="grid min-h-dvh lg:grid-cols-2" style={{ position: "relative" }}>
    <div className="noise" />
    <section className="flex flex-col" style={{ padding: "28px clamp(20px,5vw,64px)", position: "relative", zIndex: 1 }}>
      <Logo />
      <div style={{ margin: "auto 0", width: "min(420px,100%)", paddingBlock: 40 }}>
        <h1 style={{ fontSize: "clamp(32px,4vw,44px)", letterSpacing: "-.04em", margin: 0, lineHeight: 1.05 }}>{title}</h1>
        <p className="muted" style={{ margin: "12px 0 30px", lineHeight: 1.6 }}>{sub}</p>
        {children}
      </div>
    </section>
    <section className="hidden lg:grid" style={{ position: "relative", placeItems: "center", overflow: "hidden", borderLeft: "1px solid var(--border)", background: "#09090d" }}>
      <div className="aurora" /><div className="grid-bg" />
      <div style={{ position: "relative", display: "flex", gap: 22, alignItems: "center" }}>
        <VideoDemo kind="synthwave" style={{ width: 210, transform: "rotate(-6deg) translateY(30px)" }} />
        <VideoDemo kind="perfume" style={{ width: 250 }} />
        <VideoDemo kind="board" style={{ width: 210, transform: "rotate(6deg) translateY(30px)" }} />
      </div>
    </section>
  </main>;
}
