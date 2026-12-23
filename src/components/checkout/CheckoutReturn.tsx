"use client";
/* Sheet animado que aparece quando a pessoa volta do checkout (sucesso, cancelado ou botão Voltar).
   Consulta o status real do pagamento antes de mostrar o resultado. Portado do SeekerAI. */
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock3, Loader2, Sparkles, X } from "lucide-react";
import { PaymentLight } from "./PaymentLight";
import { clearAttempt, readAttempt, returnState, type CheckoutSelection, type ReturnState } from "./return";
import { brl } from "@/lib/format";
import { trackPurchase } from "@/lib/pixel";

type Status = { status: string | null; planName: string | null; credits: number | null; amount: number | null; method: string | null; saldo: number };
type Receipt = { ref: string; cancel: boolean; selection?: CheckoutSelection };

function returning(back: boolean): Receipt | null {
  const url = new URL(location.href);
  const code = url.searchParams.get("checkout");
  const saved = readAttempt();
  const hosted = code === "sucesso" || code === "cancelado";
  if (!hosted && !(back && saved)) return null;
  const ref = url.searchParams.get("session_id") || saved?.ref || "";
  return { ref, cancel: !hosted || code === "cancelado", selection: saved && saved.ref === ref ? saved.selection : saved?.selection };
}

export function CheckoutReturn() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const router = useRouter();
  useEffect(() => {
    function open(back: boolean) {
      const r = returning(back); if (!r) return;
      setReceipt(r);
      if (location.search.includes("checkout=")) router.replace(location.pathname, { scroll: false });
    }
    const show = (e: PageTransitionEvent) => { if (e.persisted) open(true); };
    open((performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward");
    const receipt = (e: Event) => { const d = (e as CustomEvent<{ ref: string; selection: CheckoutSelection }>).detail; setReceipt({ ...d, cancel: false }); };
    window.addEventListener("pageshow", show); window.addEventListener("mq:payment-receipt", receipt);
    return () => { window.removeEventListener("pageshow", show); window.removeEventListener("mq:payment-receipt", receipt); };
  }, [router]);
  if (!receipt) return null;
  return <ReturnSheet receipt={receipt} close={() => { clearAttempt(); setReceipt(null); }} />;
}

function ReturnSheet({ receipt, close }: { receipt: Receipt; close: () => void }) {
  const [state, setState] = useState<ReturnState>("checking");
  const [data, setData] = useState<Status | null>(null);
  const router = useRouter();
  useEffect(() => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>; let checks = 0;
    async function check() {
      let cur: Status | null = null;
      if (receipt.ref) {
        try { const r = await fetch(`/api/billing-status?ref=${encodeURIComponent(receipt.ref)}`, { cache: "no-store", signal: abort.signal }); if (r.ok) cur = await r.json() as Status; }
        catch { /* erro de rede não é recusa */ }
      }
      if (abort.signal.aborted) return;
      // Voltar do navegador pode correr com a confirmação: confere de novo antes de mostrar "cancelado".
      const next = returnState(cur?.status ?? null, receipt.cancel && checks >= 2);
      if (next !== "checking") { setData(cur); setState(next); if (next === "paid") { if (cur?.amount) trackPurchase(receipt.ref, cur.amount, cur.planName); router.refresh(); } return; }
      if (!receipt.ref || ++checks >= 5) setState("waiting");
      if (receipt.ref && checks < 45) timer = setTimeout(check, checks < 5 ? 1800 : 4000);
    }
    void check();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [receipt, router]);

  const success = state === "paid", failed = state === "failed" || state === "cancelled";
  const title = { checking: "Confirmando pagamento…", waiting: "Aguardando confirmação", paid: "Pagamento aprovado!", failed: "Pagamento não aprovado", cancelled: "Pagamento cancelado" }[state];
  const desc = success ? "Seus créditos já estão na conta. Escolha seus estilos na loja do acervo."
    : state === "failed" ? "O pagamento não foi concluído. Nenhum valor foi cobrado. Você pode tentar de novo."
    : state === "cancelled" ? "Você saiu antes de concluir. Quando quiser, é só tentar de novo."
    : state === "waiting" ? "Se pagou com PIX, a confirmação pode levar alguns instantes. Pode fechar: os créditos entram sozinhos." : "Estamos conferindo com o banco.";
  const Icon = success ? Check : failed ? X : state === "waiting" ? Clock3 : Loader2;
  const retry = failed && receipt.selection ? () => { close(); requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("mq:retry-payment", { detail: receipt.selection }))); } : undefined;
  return <Dialog.Root open onOpenChange={(o) => { if (!o) close(); }}>
    <Dialog.Portal><Dialog.Overlay className="co-overlay co-return-overlay">
      <Dialog.Content className={`co-sheet co-return${success ? " co-aurora" : ""}`} data-result={state}>
        <Dialog.Close className="co-close" aria-label="Fechar"><X size={16} /></Dialog.Close>
        <div className="co-head" role="status" aria-live="polite" aria-atomic="true">
          <span className="co-result-icon" key={state}><Icon className={state === "checking" ? "spin" : undefined} size={31} aria-hidden="true" /></span>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{desc}</Dialog.Description>
        </div>
        {success && data && <div className="co-receipt">
          {data.planName && <div><span>Pacote</span><strong>{data.planName}</strong></div>}
          {data.amount != null && <div><span>Valor pago</span><strong>{brl(data.amount)}</strong></div>}
          {data.method && <div><span>Forma</span><strong>{data.method === "pix" ? "PIX" : "Cartão"}</strong></div>}
          {!!data.credits && <div><span>Créditos</span><strong>+{data.credits}</strong></div>}
          <div><span>Saldo agora</span><strong><Sparkles size={14} /> {data.saldo}</strong></div>
        </div>}
        {retry && <button type="button" className="co-pay" onClick={retry}>Tentar de novo</button>}
        {success && <button type="button" className="co-pay" onClick={() => { close(); router.push("/app/loja"); }}>Escolher meus estilos</button>}
        <Dialog.Close className="co-dismiss">Fechar</Dialog.Close>
        <PaymentLight confirmed={success || failed} />
      </Dialog.Content>
    </Dialog.Overlay></Dialog.Portal>
  </Dialog.Root>;
}
