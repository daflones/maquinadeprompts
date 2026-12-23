import { db } from "@/lib/db";
import { credential } from "@/lib/gateways";
import { handle } from "@/lib/api";
import { getMpPayment, verifyMpSignature } from "@/lib/mercadopago";
import { syncOrder } from "@/lib/billing";

/* O aviso só diz qual pagamento mudou. Quem decide se foi pago é a consulta à API do Mercado Pago. */
export const POST = handle(async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const body = await req.json().catch(() => ({})) as { type?: string; topic?: string; data?: { id?: string | number } };
  const type = body.type ?? body.topic ?? q.get("type") ?? q.get("topic");
  const id = String(q.get("data.id") ?? body.data?.id ?? q.get("id") ?? "");
  if (type !== "payment" || !/^\d{1,30}$/.test(id)) return Response.json({ ignored: true });
  const secret = await credential("mercadopago", "webhook");
  if (secret && req.headers.has("x-signature") && !verifyMpSignature(req.headers, id, secret)) return new Response("assinatura inválida", { status: 401 });
  if (!(await credential("mercadopago", "secret"))) return Response.json({ ignored: true });
  // O teste do painel manda um id que não existe: responder 200 evita repetição sem fim.
  const payment = await getMpPayment(id).catch((e: Error) => { if (/: 40[04] /.test(e.message)) return null; throw e; });
  if (!payment?.external_reference || !/^[0-9a-f-]{36}$/.test(payment.external_reference)) return Response.json({ ignored: true });
  const { data: order } = await db().from("mp_orders").select("provider_ref").eq("id", payment.external_reference).eq("provider", "mercadopago").maybeSingle();
  if (order?.provider_ref) await syncOrder(order.provider_ref, true);
  return Response.json({ received: true });
});
