/* Pixel da Meta (conta Traitor, pixel "Maquina de Prompts"). O ID é público.
   Medir nunca pode travar cadastro nem pagamento: tudo aqui falha em silêncio. */
export const META_PIXEL_ID = "2403112400441706";

type Fbq = (action: "track", event: string, params?: Record<string, unknown>, options?: { eventID: string }) => void;

export function track(event: "CompleteRegistration" | "InitiateCheckout" | "Purchase", params: Record<string, unknown> = {}, eventID?: string) {
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    fbq?.("track", event, params, eventID ? { eventID } : undefined);
  } catch { /* bloqueador de anúncio ou script fora do ar */ }
}

/** Conta cada compra confirmada uma única vez neste navegador, mesmo se a pessoa voltar à página. */
export function trackPurchase(ref: string, amountCents: number, planName: string | null) {
  const key = `mq:px:${ref}`;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch { /* modo privado: o eventID ainda evita repetição */ }
  track("Purchase", { value: amountCents / 100, currency: "BRL", content_name: planName ?? "Acesso total", content_type: "product" }, ref);
}
