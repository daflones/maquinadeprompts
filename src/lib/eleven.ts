import "server-only";
import { db } from "./db";
import { openAtRest } from "./mq/server";

export const EL_BASE = "https://api.elevenlabs.io";

export async function userElevenKey(userId: string): Promise<string | null> {
  const { data } = await db().from("mp_users").select("eleven_key_enc").eq("id", userId).single();
  if (!data?.eleven_key_enc) return null;
  return openAtRest(data.eleven_key_enc, "eleven");
}

export async function el(key: string, path: string, init?: RequestInit) {
  return fetch(`${EL_BASE}${path}`, { ...init, headers: { "xi-api-key": key, "Content-Type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
}
