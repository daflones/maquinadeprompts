"use client";
/* Card do plano + sheet animado de pagamento (cartão ou PIX).
   Portado do checkout do SeekerAI: mesmo fluxo de sheet, luz de pagamento e retorno. */
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CheckCircle2, ChevronRight, CreditCard, Crown, Loader2, Lock, QrCode, Sparkles, Zap } from "lucide-react";
import { PaymentLight } from "./PaymentLight";
import { PixPay } from "./PixPay";
import { clearPix, leaveForCheckout, readPix, savePix, showReceipt, type CheckoutSelection, type PixAttempt } from "./return";
import { brl, brlNum } from "@/lib/format";
import { track } from "@/lib/pixel";

export type CheckoutPlan = { slug: string; name: string; price_cents: number; badge: string | null; description: string; features: string[]; featured: boolean };
const ACCENTS = ["#22d3ee", "#ff6a1a", "#b69cff", "#2fd27a"];
const ICONS = [Zap, Sparkles, Crown, Zap];

export function PlanCheckout({ plans }: { plans: CheckoutPlan[] }) {
  const [sheet, setSheet] = useState<{ slug: string; method: "card" | "pix" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pix, setPix] = useState<PixAttempt | null>(null);
  const accent = (slug: string) => plans.length < 2 ? "#ff6a1a" : ACCENTS[Math.max(0, plans.findIndex((p) => p.slug === slug)) % ACCENTS.length];
  const Icon = (slug: string) => ICONS[Math.max(0, plans.findIndex((p) => p.slug === slug)) % ICONS.length];

  // Volta do navegador (bfcache): destrava o botão.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(false); setSheet(null); } };
    window.addEventListener("pageshow", reset); return () => window.removeEventListener("pageshow", reset);
  }, []);
  // PIX gerado antes de a aba recarregar: mostra o mesmo código de novo.
  useEffect(() => {
    const p = readPix();
    if (p && plans.some((x) => x.slug === p.slug)) { setPix(p); setSheet({ slug: p.slug, method: "pix" }); }
  }, [plans]);
  // Enquanto houver PIX em aberto, confere o pagamento, mesmo com o sheet fechado.
  useEffect(() => {
    if (!pix) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      let status: string | null = null;
      try { const r = await fetch(`/api/billing-status?ref=${encodeURIComponent(pix!.ref)}`, { cache: "no-store", signal: abort.signal }); if (r.ok) status = ((await r.json()) as { status: string | null }).status; }
      catch { /* sem rede: tenta de novo */ }
      if (abort.signal.aborted) return;
      if (status && status !== "pending") { clearPix(); setPix(null); setSheet(null); showReceipt(pix!.ref, { slug: pix!.slug, method: "pix" }); return; }
      if (Date.now() - pix!.started > 60 * 60_000) { clearPix(); setPix(null); return; }
      timer = setTimeout(check, 4000);
    }
    timer = setTimeout(check, 4000);
    return () => { abort.abort(); clearTimeout(timer); };
  }, [pix]);
  // Plano escolhido na landing (?plano=slug) abre direto a escolha de pagamento. Pagar ainda exige o clique.
  const intent = useRef(false);
  useEffect(() => {
    if (intent.current) return; intent.current = true;
    const slug = new URLSearchParams(location.search).get("plano");
    // Links antigos (?plano=pro) apontam para pacotes que não existem mais: abre o plano atual.
    const plan = slug ? plans.find((p) => p.slug === slug) ?? plans[0] : undefined;
    if (plan) { history.replaceState(null, "", location.pathname); setSheet({ slug: plan.slug, method: "pix" }); }
  }, [plans]);
  // "Tentar de novo" vindo do sheet de retorno.
  useEffect(() => {
    const retry = (e: Event) => { const c = (e as CustomEvent<CheckoutSelection>).detail; if (c && plans.some((p) => p.slug === c.slug)) { setError(""); setSheet({ slug: c.slug, method: c.method }); } };
    window.addEventListener("mq:retry-payment", retry); return () => window.removeEventListener("mq:retry-payment", retry);
  }, [plans]);

  async function pay() {
    if (!sheet || busy) return;
    setBusy(true); setError("");
    // Antes do pedido, para dar tempo de sair antes da ida para o checkout.
    const plan = plans.find((p) => p.slug === sheet.slug);
    if (plan) track("InitiateCheckout", { value: plan.price_cents / 100, currency: "BRL", content_name: plan.name, content_type: "product" });
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planSlug: sheet.slug, method: sheet.method }) });
      const data = await res.json() as { checkoutUrl?: string; pix?: { code: string; image: string | null }; reference?: string; error?: string };
      if (res.ok && data.pix && data.reference) {
        const attempt = { ref: data.reference, ...data.pix, slug: sheet.slug, started: Date.now() };
        savePix(attempt); setPix(attempt); setBusy(false); return;
      }
      if (!res.ok || !data.checkoutUrl) { setError(data.error ?? "Não foi possível abrir o pagamento."); setBusy(false); return; }
      leaveForCheckout(data.checkoutUrl, data.reference ?? "", { slug: sheet.slug, method: sheet.method });
    } catch { setError("Falha de conexão. Tente de novo."); setBusy(false); }
  }

  const openPix = pix && sheet?.method === "pix" && pix.slug === sheet.slug ? pix : null;
  const sPlan = sheet ? plans.find((p) => p.slug === sheet.slug) : null;
  return <div>
    <div className={plans.length > 1 ? "grid gap-5 md:grid-cols-3" : "grid gap-5"} style={plans.length > 1 ? undefined : { maxWidth: 460 }}>
      {plans.map((p) => { const I = Icon(p.slug); return <article key={p.slug} className={`plan-card${p.featured ? " featured" : ""}`} style={{ "--plan-accent": accent(p.slug) } as CSSProperties}>
        {p.badge && <span className="plan-flag">{p.badge}</span>}
        <div className="flex items-center gap-3"><span className="plan-icon"><I size={21} /></span><h3 style={{ fontSize: 22, margin: 0 }}>{p.name}</h3></div>
        <div className="plan-price"><span>R$</span><strong>{brlNum(p.price_cents)}</strong></div>
        <p style={{ margin: "8px 0 0", fontSize: 14, color: "var(--fg2)" }}><strong style={{ color: "var(--white)" }}>Todos os prompts</strong> · pagamento único</p>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "12px 0 0" }}>{p.description}</p>
        <ul className="plan-features">{p.features.map((f) => <li key={f}><CheckCircle2 size={15} />{f}</li>)}</ul>
        <button type="button" className={`btn ${p.featured ? "btn-primary" : "btn-glass"}`} style={{ marginTop: "auto", minHeight: 48 }} disabled={busy}
          onClick={() => { setError(""); setSheet({ slug: p.slug, method: "pix" }); }}>Liberar acesso <ChevronRight size={15} /></button>
      </article>; })}
    </div>

    {sheet && sPlan && <Dialog.Root open onOpenChange={(o) => { if (!o && !busy) setSheet(null); }}>
      <Dialog.Portal><Dialog.Overlay className="co-overlay">
        <Dialog.Content className="co-sheet" aria-busy={busy} style={{ "--plan-accent": accent(sheet.slug) } as CSSProperties}>
          <Dialog.Close className="co-close" aria-label="Fechar" disabled={busy}>×</Dialog.Close>
          {busy && <PaymentLight />}
          <header className="co-head">
            <span className="co-ico" aria-hidden="true">{(() => { const I = Icon(sheet.slug); return <I size={24} />; })()}</span>
            <Dialog.Title>{sPlan.name}</Dialog.Title>
            <Dialog.Description>{brl(sPlan.price_cents)} · pagamento único · todos os prompts</Dialog.Description>
          </header>
          {openPix ? <PixPay pix={openPix} other={() => { clearPix(); setPix(null); }} /> : <>
          <ul className="co-block co-benefits">
            {sPlan.features.slice(0, 5).map((f) => <li key={f}><CheckCircle2 size={15} aria-hidden="true" /><span>{f}</span></li>)}
          </ul>
          <div className="co-block co-methods" role="radiogroup" aria-label="Forma de pagamento">
            {([["pix", "PIX", "Aprovação na hora pelo app do banco", QrCode], ["card", "Cartão de crédito", "Visa, Mastercard, Elo e outros", CreditCard]] as const).map(([key, label, hint, I]) =>
              <button type="button" role="radio" key={key} aria-checked={sheet.method === key} disabled={busy} tabIndex={sheet.method === key ? 0 : -1}
                className={sheet.method === key ? "co-method on" : "co-method"} onClick={() => setSheet({ ...sheet, method: key })}
                onKeyDown={(e) => { if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); setSheet({ ...sheet, method: key === "pix" ? "card" : "pix" }); } }}>
                <span className="co-radio" aria-hidden="true" /><I size={17} className="co-m-ico" aria-hidden="true" />
                <span><strong>{label}</strong><small>{hint}</small></span>
              </button>)}
          </div>
          {error && <p role="alert" className="alert alert-error">{error}</p>}
          <button type="button" className="co-pay" disabled={busy} onClick={() => void pay()}>
            {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : null}
            {busy ? sheet.method === "pix" ? "Gerando seu PIX…" : "Abrindo pagamento seguro…" : `Pagar ${brl(sPlan.price_cents)}`}
          </button>
          <p className="co-note"><Lock size={11} aria-hidden="true" /> Pagamento seguro. O acesso é liberado assim que o pagamento é confirmado.</p>
          </>}
        </Dialog.Content>
      </Dialog.Overlay></Dialog.Portal>
    </Dialog.Root>}
  </div>;
}

