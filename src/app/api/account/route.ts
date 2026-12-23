import { z } from "zod";
import { apiUser, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { readEnvelope } from "@/lib/mq/server";
import { handle } from "@/lib/api";

const Body = z.object({ name: z.string().trim().min(2).max(80).optional(), current: z.string().optional(), password: z.string().min(8).max(200).optional() });

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { body, reply } = await readEnvelope<unknown>(req);
  const p = Body.safeParse(body);
  if (!p.success) return reply({ error: "Dados inválidos (senha nova com 8+ caracteres)." }, 400);
  const patch: Record<string, string> = {};
  if (p.data.name) patch.name = p.data.name;
  if (p.data.password) {
    const { data } = await db().from("mp_users").select("password_hash").eq("id", u.id).single();
    // Conta criada pelo Google ainda não tem senha: a primeira não pede a atual.
    if (!data || (data.password_hash && !(await verifyPassword(p.data.current ?? "", data.password_hash)))) return reply({ error: "Senha atual incorreta." }, 400);
    patch.password_hash = await hashPassword(p.data.password);
  }
  if (Object.keys(patch).length) await db().from("mp_users").update(patch).eq("id", u.id);
  return reply({ ok: true });
});
