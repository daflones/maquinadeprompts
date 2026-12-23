import { db } from "@/lib/db";
import { credential } from "@/lib/gateways";
import { handle } from "@/lib/api";
import { verifyMcSignature } from "@/lib/mercosulpay";
import { syncOrder } from "@/lib/billing";

/* O aviso só diz qual cobrança mudou. Quem decide se foi paga é a consulta à API da MercosulPay. */
export const POST = handle(async (req: Request) => {
  const raw = await req.text();
  const secret = await credential("mercosulpay", "webhook");
  if (secret && !verifyMcSignature(req.headers, raw, secret)) return new Response("assinatura inválida", { status: 401 });
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(raw) as Record<string, unknown>; } catch { /* corpo inválido: ignora */ }
  const data = (typeof body.data === "object" && body.data ? body.data : body) as { reference_id?: unknown; transaction_id?: unknown };
  const reference = String(data.reference_id ?? ""), charge = String(data.transaction_id ?? "");
  if (!/^[0-9a-f-]{36}$/.test(reference) && !charge) return Response.json({ ignored: true });
  // A mesma conta MercosulPay atende outros projetos: só interessa o que é pedido nosso.
  let q = db().from("mp_orders").select("provider_ref").eq("provider", "mercosulpay");
  q = /^[0-9a-f-]{36}$/.test(reference) ? q.eq("id", reference) : q.eq("provider_ref", charge);
  const { data: order } = await q.maybeSingle();
  if (!order?.provider_ref) return Response.json({ ignored: true });
  await syncOrder(order.provider_ref, true);
  return Response.json({ received: true });
});
