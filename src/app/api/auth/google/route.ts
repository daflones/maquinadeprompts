import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { audit, db } from "@/lib/db";
import { createSession, isAdminEmail, rateLimit } from "@/lib/auth";
import { googleClientId, NONCE_COOKIE, verifyGoogleToken } from "@/lib/google";
import { readEnvelope } from "@/lib/mq/server";
import { clientIp, fail, handle } from "@/lib/api";

const NO_STORE = { headers: { "Cache-Control": "no-store" } };

/** Dados para desenhar o botão: ID do cliente e o nonce preso a este navegador. */
export const GET = handle(async () => {
  const clientId = await googleClientId();
  if (!clientId) return Response.json({ clientId: null }, NO_STORE);
  const jar = await cookies();
  // Reaproveita o nonce para que duas abas abertas funcionem.
  const nonce = jar.get(NONCE_COOKIE)?.value ?? randomBytes(24).toString("base64url");
  jar.set(NONCE_COOKIE, nonce, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth/google", maxAge: 60 * 60 * 12 });
  return Response.json({ clientId, nonce }, NO_STORE);
});

const Body = z.object({ credential: z.string().min(20).max(8000) });

export const POST = handle(async (req: Request) => {
  if (!rateLimit(`google:${clientIp(req)}`, 20, 15 * 60 * 1000)) return fail("Muitas tentativas. Espere alguns minutos.", 429);
  const { body, reply } = await readEnvelope<unknown>(req);
  const p = Body.safeParse(body);
  const jar = await cookies();
  const nonce = jar.get(NONCE_COOKIE)?.value;
  const clientId = await googleClientId();
  if (!clientId) return reply({ error: "O login com Google não está disponível agora." }, 503);
  const g = p.success && nonce ? await verifyGoogleToken(p.data.credential, clientId, nonce) : null;
  if (!g) return reply({ error: "O Google não confirmou o login. Recarregue a página e tente de novo." }, 401);

  const now = new Date().toISOString();
  const cols = "id,role,banned,google_sub";
  let { data: u, error } = await db().from("mp_users").select(cols).eq("google_sub", g.sub).maybeSingle();
  if (error) throw error;
  let linking = false;
  if (!u) {
    ({ data: u, error } = await db().from("mp_users").select(cols).eq("email", g.email).maybeSingle());
    if (error) throw error;
    if (u) {
      if (u.google_sub || !g.authoritative) return reply({ error: "Esse e-mail já tem conta. Entre com sua senha." }, 409);
      linking = true;
    }
  }
  const admin = g.authoritative && isAdminEmail(g.email);

  if (u) {
    if (u.banned) return reply({ error: "Conta suspensa. Fale com o suporte." }, 403);
    const role = u.role === "admin" || admin ? "admin" : "user";
    const patch: Record<string, string | null> = { avatar_url: g.picture, last_login_at: now, role };
    // O cadastro por senha não confirma o e-mail: outra pessoa pode ter criado a conta antes.
    // Quem provou ser dono do e-mail fica com ela; a senha e as sessões antigas deixam de valer.
    if (linking) Object.assign(patch, { google_sub: g.sub, password_hash: null, sessions_from: now });
    const { error: e } = await db().from("mp_users").update(patch).eq("id", u.id);
    if (e) throw e;
    if (linking) await audit(u.id, "user.google.link", g.email);
    await createSession(u.id);
    jar.delete({ name: NONCE_COOKIE, path: "/api/auth/google" });
    return reply({ ok: true, role, created: false });
  }

  const role = admin ? "admin" : "user";
  const { data: created, error: e } = await db().from("mp_users").insert({
    name: g.name, email: g.email, google_sub: g.sub, avatar_url: g.picture, role, last_login_at: now,
  }).select("id").single();
  if (e || !created) { console.error("[google] cadastro", e); return reply({ error: "Não foi possível criar a conta." }, 500); }
  await createSession(created.id);
  await audit(created.id, "user.register", g.email, { via: "google" });
  jar.delete({ name: NONCE_COOKIE, path: "/api/auth/google" });
  return reply({ ok: true, role, created: true });
});
