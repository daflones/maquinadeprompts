import "server-only";
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";

const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, l: number) => Promise<Buffer>;
export const SESSION_COOKIE = "mq_session";

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false;
  const [alg, s, h] = stored.split("$");
  if (alg !== "scrypt" || !s || !h) return false;
  const expected = Buffer.from(h, "base64");
  const got = await scryptAsync(password, Buffer.from(s, "base64"), expected.length);
  return timingSafeEqual(expected, got);
}

function secret() {
  const s = process.env.SESSION_SECRET || process.env.MQ_MASTER_KEY;
  if (!s) throw new Error("SESSION_SECRET ausente");
  return new TextEncoder().encode(s + ":session");
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId }).setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime("30d").sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export type User = {
  id: string; email: string; name: string; role: "user" | "admin"; full_access: boolean;
  banned: boolean; eleven_key_hint: string | null; avatar_hue: number; avatar_url: string | null; created_at: string; onboarded_at: string | null;
};

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const { data } = await db().from("mp_users")
      .select("id,email,name,role,full_access,banned,eleven_key_hint,avatar_hue,avatar_url,created_at,onboarded_at,sessions_from")
      .eq("id", payload.sub as string).maybeSingle();
    if (!data || data.banned) return null;
    const { sessions_from, ...user } = data;
    // iat vem em segundos inteiros
    if (sessions_from && (payload.iat ?? 0) < Math.floor(Date.parse(sessions_from) / 1000)) return null;
    return user as User;
  } catch { return null; }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/entrar");
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/app");
  return u;
}

/** Para route handlers: devolve o usuário ou uma Response de erro. */
export async function apiUser(admin = false): Promise<User | Response> {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Entre na sua conta." }, { status: 401 });
  if (admin && u.role !== "admin") return Response.json({ error: "Acesso restrito." }, { status: 403 });
  return u;
}

export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}

/* Limite simples de tentativas por IP (memória do processo). */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length <= max;
}
