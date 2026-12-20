import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncOrder } from "@/lib/billing";

export async function GET(req: Request) {
  const u = await apiUser(); if (u instanceof Response) return u;
  const ref = new URL(req.url).searchParams.get("ref") ?? "";
  const { data: own } = await db().from("mp_orders").select("user_id").eq("provider_ref", ref).maybeSingle();
  if (!own || own.user_id !== u.id) return Response.json({ status: null }, { status: 404 });
  const { status, order } = await syncOrder(ref);
  const { data: me } = await db().from("mp_users").select("credits").eq("id", u.id).single();
  return Response.json({
    status, planName: order?.plan_name ?? null, credits: order?.credits ?? null, amount: order?.amount_cents ?? null,
    method: order?.method ?? null, saldo: me?.credits ?? 0,
  }, { headers: { "Cache-Control": "no-store" } });
}
