"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";

type GoogleId = {
  initialize(o: { client_id: string; nonce: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, o: Record<string, string | number>): void;
};
declare global { interface Window { google?: { accounts?: { id?: GoogleId } } } }

export type AuthResult = { ok?: boolean; role?: string; created?: boolean; error?: string };

let script: Promise<void> | null = null;
function loadScript() {
  if (!script) script = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client?hl=pt-BR"; s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { script = null; s.remove(); reject(new Error("gsi")); };
    document.head.appendChild(s);
  });
  return script;
}

/** Botão oficial do Google. Não aparece enquanto o login com Google não estiver configurado. */
export function GoogleButton({ onDone, onError }: { onDone: (r: AuthResult) => void; onError: (m: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"off" | "ready" | "busy">("off");
  const cb = useRef({ onDone, onError });
  useEffect(() => { cb.current = { onDone, onError }; });

  useEffect(() => {
    let alive = true;
    async function finish(credential: string) {
      setState("busy"); cb.current.onError("");
      try {
        const r = await secureFetch<AuthResult>("/api/auth/google", { credential });
        if (r.ok && r.data.ok) { cb.current.onDone(r.data); return; }
        cb.current.onError(r.data.error ?? "Não deu certo.");
      } catch { cb.current.onError("Falha de conexão. Tente de novo."); }
      if (alive) setState("ready");
    }
    (async () => {
      const cfg = await fetch("/api/auth/google").then((r) => r.json()) as { clientId?: string | null; nonce?: string };
      if (!cfg.clientId || !cfg.nonce) return;
      await loadScript();
      const id = window.google?.accounts?.id;
      if (!alive || !id || !box.current) return;
      id.initialize({ client_id: cfg.clientId, nonce: cfg.nonce, callback: (r) => void finish(r.credential) });
      box.current.replaceChildren();
      const width = Math.min(400, Math.max(200, Math.floor(box.current.parentElement?.clientWidth ?? 360)));
      id.renderButton(box.current, { type: "standard", theme: "filled_black", size: "large", shape: "pill", text: "continue_with", logo_alignment: "center", locale: "pt-BR", width });
      setState("ready");
    })().catch(() => { /* sem o Google, segue o e-mail e senha */ });
    return () => { alive = false; };
  }, []);

  return <div style={state === "off" ? { height: 0, overflow: "hidden" } : undefined} aria-hidden={state === "off"}>
    <div style={{ position: "relative", minHeight: state === "off" ? 0 : 44, display: "grid", placeItems: "center" }}>
      <div ref={box} style={{ colorScheme: "light", visibility: state === "busy" ? "hidden" : "visible" }} />
      {state === "busy" && <span className="flex items-center gap-2 muted" style={{ position: "absolute", fontSize: 14 }}><Loader2 size={17} className="spin" /> Entrando com o Google…</span>}
    </div>
    <div className="flex items-center gap-3 muted" style={{ fontSize: 12.5, marginTop: 16 }}><hr className="divider" style={{ flex: 1 }} />ou com e-mail<hr className="divider" style={{ flex: 1 }} /></div>
  </div>;
}
