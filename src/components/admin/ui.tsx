"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "../ui/toast";

/** Chamada JSON para as rotas do admin: mostra aviso e atualiza a página. */
export function useAdmin() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function call(method: string, url: string, body?: unknown, done = "Feito!") {
    setBusy(url + method);
    try {
      const r = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const d = await r.json().catch(() => ({})) as { error?: string };
      if (!r.ok) { toast(d.error ?? "Não deu certo."); return null; }
      toast(done); router.refresh(); return d;
    } catch { toast("Sem conexão. Tente de novo."); return null; }
    finally { setBusy(null); }
  }
  return { call, busy };
}

/** Botão que pede um segundo clique para confirmar ações destrutivas. */
export function ConfirmBtn({ onConfirm, children, className = "btn btn-ghost btn-xs", ask = "Confirmar?" }: { onConfirm: () => Promise<unknown> | void; children: ReactNode; className?: string; ask?: string }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  return <button className={armed ? "btn btn-danger btn-xs" : className} disabled={busy}
    onBlur={() => setArmed(false)}
    onClick={async () => { if (!armed) { setArmed(true); return; } setBusy(true); await onConfirm(); setBusy(false); setArmed(false); }}>
    {busy ? <Loader2 size={13} className="spin" /> : null}{armed ? ask : children}
  </button>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => onChange(!on)}><span /></button>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="flex flex-col" style={{ gap: 0 }}><span className="label">{label}</span>{children}{hint && <small className="muted" style={{ fontSize: 12, marginTop: 6 }}>{hint}</small>}</label>;
}
