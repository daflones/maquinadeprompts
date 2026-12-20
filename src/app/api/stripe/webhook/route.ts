import { db } from "@/lib/db";
import { syncOrder } from "@/lib/billing";
import { verifyStripeSignature, webhookSecret } from "@/lib/stripe";

/* Opcional: o retorno do checkout já confirma o pagamento consultando a Stripe.
   Se STRIPE_WEBHOOK_SECRET estiver configurado, este endpoint confirma também
   pagamentos PIX que terminam depois que a pessoa fechou a página. */
export async function POST(req: Request) {
  const secret = await webhookSecret();
  const payload = await req.text();
  if (!secret || !verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) return new Response("assinatura inválida", { status: 400 });
  const evt = JSON.parse(payload) as { type: string; data: { object: { id: string; metadata?: Record<string, string> } } };
  const obj = evt.data.object;
  if (obj.metadata?.app !== "maquinadeprompts") return Response.json({ ignored: true });
  if (evt.type.startsWith("checkout.session.")) {
    if (evt.type === "checkout.session.async_payment_failed") await db().from("mp_orders").update({ status: "failed" }).eq("provider_ref", obj.id).eq("status", "pending");
    else await syncOrder(obj.id);
  }
  return Response.json({ received: true });
}
