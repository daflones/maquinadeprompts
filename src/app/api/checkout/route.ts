import { apiUser, rateLimit } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { gatewaysFor, type Gateway, type Method } from "@/lib/gateways";
import { createCardCheckout, createMpPix } from "@/lib/mercadopago";
import { createMcPix } from "@/lib/mercosulpay";
import { appUrl, stripe, type StripeSession } from "@/lib/stripe";

type Charge = { orderId: string; amountCents: number; title: string; email: string };
type Created = { ref: string; checkoutUrl?: string; pix?: { code: string; image: string | null } };

async function create(gateway: Gateway, method: Method, c: Charge): Promise<Created> {
  if (gateway === "stripe") return stripeCheckout(method, c);
  if (method === "card") {
    const ref = `mpc_${c.orderId}`;
    return { ref, checkoutUrl: await createCardCheckout(c, ref) };
  }
  const { ref, ...pix } = gateway === "mercosulpay" ? await createMcPix(c) : await createMpPix(c);
  return { ref, pix };
}

async function stripeCheckout(method: Method, c: Charge): Promise<Created> {
  const base = appUrl();
  const form: Record<string, string> = {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "brl",
    "line_items[0][price_data][unit_amount]": String(c.amountCents),
    "line_items[0][price_data][product_data][name]": c.title,
    "line_items[0][price_data][product_data][description]": "Acesso a todos os prompts de vídeo do acervo. Pagamento único.",
    "allowed_payment_method_types[0]": method,
    success_url: `${base}/app/planos?checkout=sucesso&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/app/planos?checkout=cancelado`,
    client_reference_id: c.orderId,
    customer_email: c.email,
    "metadata[app]": "maquinadeprompts",
    "metadata[order_id]": c.orderId,
    "metadata[kind]": "maquina_prompts_pack",
    "payment_intent_data[metadata][app]": "maquinadeprompts",
    "payment_intent_data[metadata][order_id]": c.orderId,
    locale: "pt-BR",
  };
  if (method === "pix") form["payment_method_options[pix][expires_after_seconds]"] = "3600";
  const s = await stripe<StripeSession>("checkout/sessions", { form });
  if (!s.url) throw new Error("stripe: sessão sem endereço");
  return { ref: s.id, checkoutUrl: s.url };
}

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  if (!rateLimit(`co:${u.id}`, 10, 10 * 60_000)) return fail("Muitas tentativas de pagamento. Espere alguns minutos.", 429);
  const { planSlug, method } = await req.json() as { planSlug?: string; method?: string };
  if (u.full_access) return fail("Você já tem acesso a todos os prompts. Não precisa pagar de novo.", 409);
  if (method !== "card" && method !== "pix") return fail("Escolha cartão ou PIX.");
  const { data: plan } = await db().from("mp_plans").select("*").eq("slug", planSlug ?? "").eq("active", true).maybeSingle();
  if (!plan) return fail("Plano não encontrado. Atualize a página.", 404);
  const gateways = await gatewaysFor(method);
  if (!gateways.length) return fail("Pagamentos ainda não configurados. Fale com o suporte.", 503);

  const { data: order, error } = await db().from("mp_orders").insert({
    user_id: u.id, plan_id: plan.id, plan_name: plan.name, amount_cents: plan.price_cents, method, provider: gateways[0],
  }).select("id").single();
  if (error) throw error;

  const charge: Charge = { orderId: order.id, amountCents: plan.price_cents, title: `Máquina de Prompts · ${plan.name}`, email: u.email };
  for (const gateway of gateways) {
    let made: Created;
    try { made = await create(gateway, method, charge); }
    catch (e) { console.error(`[checkout] ${gateway}`, e); continue; }
    const { error: saveError } = await db().from("mp_orders").update({ provider: gateway, provider_ref: made.ref }).eq("id", order.id);
    if (saveError) throw saveError; // sem a referência salva o pagamento não liberaria o acesso
    await audit(u.id, "checkout.create", order.id, { plan: plan.slug, method, gateway });
    return Response.json({ checkoutUrl: made.checkoutUrl, pix: made.pix, reference: made.ref });
  }
  await db().from("mp_orders").update({ status: "failed" }).eq("id", order.id);
  return fail(method === "pix" ? "Não foi possível gerar o PIX agora. Tente o cartão ou tente de novo." : "Não foi possível abrir o pagamento agora. Tente o PIX ou tente de novo.", 503);
});
