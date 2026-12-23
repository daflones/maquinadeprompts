"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Lock, ShieldCheck } from "lucide-react";
import { secureFetch } from "@/lib/mq/client";
import { track } from "@/lib/pixel";
import { GoogleButton, type AuthResult } from "./GoogleButton";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const plano = sp.get("plano");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function done(r: AuthResult, created: boolean) {
    if (created) { track("CompleteRegistration"); router.replace(`/boas-vindas${plano ? `?plano=${encodeURIComponent(plano)}` : ""}`); router.refresh(); return; }
    try { sessionStorage.setItem("mq_intro", "1"); } catch { /* modo privado */ }
    router.replace(plano ? `/app/planos?plano=${encodeURIComponent(plano)}` : sp.get("next") ?? (r.role === "admin" ? "/admin" : "/app"));
    router.refresh();
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const res = await secureFetch<AuthResult>(`/api/auth/${mode}`, Object.fromEntries(f));
      if (!res.ok || !res.data.ok) { setError(res.data.error ?? "Não deu certo."); setBusy(false); return; }
      done(res.data, mode === "register");
    } catch { setError("Falha de conexão. Tente de novo."); setBusy(false); }
  }
  return <form onSubmit={submit} className="flex flex-col gap-4">
    <GoogleButton onDone={(r) => done(r, !!r.created)} onError={setError} />
    {mode === "register" && <div><label className="label" htmlFor="name">Seu nome</label><input className="input" id="name" name="name" autoComplete="name" required minLength={2} /></div>}
    <div><label className="label" htmlFor="email">E-mail</label><input className="input" id="email" name="email" type="email" autoComplete="email" required /></div>
    <div><label className="label" htmlFor="password">Senha</label><input className="input" id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : 1} />
      {mode === "register" && <p className="hint">Mínimo de 8 caracteres.</p>}</div>
    {error && <p className="alert alert-error" role="alert">{error}</p>}
    <button className="btn btn-primary" style={{ minHeight: 50 }} disabled={busy}>{busy ? <Loader2 size={17} className="spin" /> : null}{mode === "login" ? "Entrar" : "Criar minha conta"}{!busy && <ArrowRight size={17} />}</button>
    <p className="hint flex items-center justify-center gap-1.5" style={{ textAlign: "center" }}><ShieldCheck size={13} /> Seus dados viajam cifrados com a CMQ-1 <Lock size={11} /></p>
    <p style={{ textAlign: "center", fontSize: 14, color: "var(--fg2)" }}>
      {mode === "login" ? <>Ainda não tem conta? <Link className="grad-text" style={{ fontWeight: 600 }} href={`/cadastro${plano ? `?plano=${plano}` : ""}`}>Criar conta</Link></>
        : <>Já tem conta? <Link className="grad-text" style={{ fontWeight: 600 }} href={`/entrar${plano ? `?plano=${plano}` : ""}`}>Entrar</Link></>}
    </p>
  </form>;
}
