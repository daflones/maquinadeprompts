import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, isAdminEmail, rateLimit, verifyPassword } from "@/lib/auth";
import { readEnvelope } from "@/lib/mq/server";
import { clientIp, fail, handle } from "@/lib/api";

const Body = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export const POST = handle(async (req: Request) => {
  if (!rateLimit(`login:${clientIp(req)}`, 20, 15 * 60 * 1000)) return fail("Muitas tentativas. Espere alguns minutos.", 429);
  const { body, reply } = await readEnvelope<unknown>(req);
  const p = Body.safeParse(body);
  if (!p.success) return reply({ error: "E-mail ou senha inválidos." }, 400);
  const { data: u } = await db().from("mp_users").select("id,password_hash,banned,role,email").eq("email", p.data.email).maybeSingle();
  if (u && !u.password_hash) return reply({ error: "Essa conta entra com o Google. Use o botão Continuar com o Google." }, 401);
  if (!u || !(await verifyPassword(p.data.password, u.password_hash))) return reply({ error: "E-mail ou senha incorretos." }, 401);
  if (u.banned) return reply({ error: "Conta suspensa. Fale com o suporte." }, 403);
  const role = u.role === "admin" || isAdminEmail(u.email) ? "admin" : "user";
  await db().from("mp_users").update({ last_login_at: new Date().toISOString(), role }).eq("id", u.id);
  await createSession(u.id);
  return reply({ ok: true, role });
});
