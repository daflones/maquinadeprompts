import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";

const Body = z.object({ goal: z.string().trim().max(40).optional(), origem: z.string().trim().max(40).optional(), tour: z.boolean().optional(), done: z.boolean().optional(), reset: z.boolean().optional() });

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const p = Body.safeParse(await req.json()); if (!p.success) return fail("Dados inválidos.");
  const { data: row } = await db().from("mp_users").select("onboarding").eq("id", u.id).single();
  const { done, reset, ...rest } = p.data;
  const onboarding = { ...(row?.onboarding ?? {}), ...rest, ...(done ? { concluido_em: new Date().toISOString() } : {}) };
  await db().from("mp_users").update({ onboarding, ...(done ? { onboarded_at: new Date().toISOString() } : {}), ...(reset ? { onboarded_at: null } : {}) }).eq("id", u.id);
  if (done) await audit(u.id, "onboarding.done", u.id, rest);
  return Response.json({ ok: true });
});
