export type CheckoutSelection = { slug: string; method: "card" | "pix" };
export type ReturnState = "checking" | "waiting" | "paid" | "failed" | "cancelled";
const KEY = "mq:checkout:v1";
const MAX_AGE = 24 * 60 * 60 * 1000;
export type Attempt = { ref: string; started: number; selection: CheckoutSelection };

export function leaveForCheckout(url: string, ref: string, selection: CheckoutSelection) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ref, started: Date.now(), selection } satisfies Attempt)); } catch { /* nunca bloquear o checkout */ }
  location.assign(url);
}
export function readAttempt(): Attempt | null {
  try {
    const a = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Attempt | null;
    return a && Date.now() - a.started < MAX_AGE ? a : null;
  } catch { return null; }
}
export function clearAttempt() { try { sessionStorage.removeItem(KEY); } catch { /* */ } }
export function returnState(status: string | null, cancelled: boolean): ReturnState {
  if (status === "paid") return "paid";
  if (status === "failed" || status === "expired" || status === "refunded") return "failed";
  if ((cancelled && status === "pending") || status === "cancelled") return "cancelled";
  return "checking";
}

/* PIX aberto na própria página: guardado para continuar de onde parou se o celular recarregar a aba
   enquanto a pessoa paga no app do banco. */
const PIX_KEY = "mq:pix:v1";
const PIX_MAX_AGE = 60 * 60 * 1000;
export type PixAttempt = { ref: string; code: string; image: string | null; slug: string; started: number };
export function savePix(p: PixAttempt) { try { sessionStorage.setItem(PIX_KEY, JSON.stringify(p)); } catch { /* */ } }
export function readPix(): PixAttempt | null {
  try {
    const p = JSON.parse(sessionStorage.getItem(PIX_KEY) ?? "null") as PixAttempt | null;
    return p && Date.now() - p.started < PIX_MAX_AGE ? p : null;
  } catch { return null; }
}
export function clearPix() { try { sessionStorage.removeItem(PIX_KEY); } catch { /* */ } }
/** Abre o recibo animado (CheckoutReturn) sem sair da página. */
export function showReceipt(ref: string, selection: CheckoutSelection) {
  window.dispatchEvent(new CustomEvent("mq:payment-receipt", { detail: { ref, selection } }));
}
