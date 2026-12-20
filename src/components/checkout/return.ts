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
