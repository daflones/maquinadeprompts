import { z } from "zod";
import { db, audit } from "@/lib/db";
import { createSession, hashPassword, isAdminEmail, rateLimit } from "@/lib/auth";
import { readEnvelope } from "@/lib/mq/server";
import { clientIp, fail, handle } from "@/lib/api";

const Body = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email().max(160), password: z.string().min(8).max(200) });

export const POST = handle(async (req: Request) => {
  if (!rateLimit(`reg:${clientIp(req)}`, 8, 60 * 60 * 1000)) return fail("Muitas tentativas. Tente mais tarde.", 429);
  const { body, reply } = await readEnvelope<unknown>(req);
  const p = Body.safeParse(body);
  if (!p.success) return reply({ error: "Confira nome, e-mail e senha (mínimo 8 caracteres)." }, 400);
  const { name, email, password } = p.data;
  const { data: exists } = await db().from("mp_users").select("id,password_hash").eq("email", email).maybeSingle();
  if (exists) return reply({ error: exists.password_hash ? "Esse e-mail já tem conta. Entre com sua senha." : "Esse e-mail já tem conta. Entre com o Google." }, 409);
  const { data, error } = await db().from("mp_users").insert({
    name, email, password_hash: await hashPassword(password), role: isAdminEmail(email) ? "admin" : "user", last_login_at: new Date().toISOString(),
  }).select("id,role").single();
  if (error || !data) return reply({ error: "Não foi possível criar a conta." }, 500);
  await createSession(data.id);
  await audit(data.id, "user.register", email);
  return reply({ ok: true, role: data.role });
});
