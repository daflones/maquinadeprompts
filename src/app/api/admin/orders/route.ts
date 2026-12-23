import { z } from "zod";
import { randomUUID } from "node:crypto";
import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";

const Body = z.object({ email: z.string().trim().toLowerCase().email(), amount_cents: z.number().int().min(0).max(10_000_000).default(0), note: z.string().trim().max(80).default("Acesso manual") });

/** Lança um pedido manual já pago (ex.: venda por fora, cortesia). */
export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const p = Body.safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  const { data: u } = await db().from("mp_users").select("id").eq("email", p.data.email).maybeSingle();
  if (!u) return fail("Nenhuma conta com esse e-mail.", 404);
  const ref = `manual_${randomUUID()}`;
  const { error } = await db().from("mp_orders").insert({ user_id: u.id, plan_name: p.data.note, amount_cents: p.data.amount_cents, method: "manual", provider: "manual", provider_ref: ref });
  if (error) throw error;
  const { error: paidError } = await db().rpc("mp_mark_paid", { p_ref: ref });
  if (paidError) throw paidError;
  await audit(a.id, "admin.order.manual", u.id, p.data);
  return Response.json({ ok: true });
});
