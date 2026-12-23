import { db } from "@/lib/db";
import { refundOrder, syncOrder } from "@/lib/billing";
import { stripe, verifyStripeSignature, webhookSecret } from "@/lib/stripe";

type StripeObject = { id: string; metadata?: Record<string, string>; payment_intent?: string | null; refunded?: boolean };

/* O retorno do checkout já confirma o pagamento consultando a Stripe. Este endpoint confirma também
   o PIX pago depois que a pessoa fechou a página, e tira os créditos em estorno ou contestação. */
export async function POST(req: Request) {
  const secret = await webhookSecret();
  const payload = await req.text();
  if (!secret || !verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) return new Response("assinatura inválida", { status: 400 });
  const evt = JSON.parse(payload) as { type: string; data: { object: StripeObject } };
  const obj = evt.data.object;
  if (evt.type.startsWith("checkout.session.")) {
    if (obj.metadata?.app !== "maquinadeprompts") return Response.json({ ignored: true });
    if (evt.type === "checkout.session.async_payment_failed") await db().from("mp_orders").update({ status: "failed" }).eq("provider_ref", obj.id).eq("status", "pending");
    else await syncOrder(obj.id, true);
  } else if ((evt.type === "charge.refunded" && obj.refunded) || evt.type === "charge.dispute.created") {
    if (!obj.payment_intent) return Response.json({ ignored: true });
    const intent = await stripe<{ metadata?: Record<string, string> }>(`payment_intents/${encodeURIComponent(obj.payment_intent)}`);
    if (intent.metadata?.app !== "maquinadeprompts" || !intent.metadata.order_id) return Response.json({ ignored: true });
    await refundOrder(intent.metadata.order_id);
  }
  return Response.json({ received: true });
}
