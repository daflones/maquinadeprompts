import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { maskKey, readEnvelope, sealAtRest } from "@/lib/mq/server";
import { el } from "@/lib/eleven";
import { handle } from "@/lib/api";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const { body, reply } = await readEnvelope<{ key?: string }>(req);
  const key = (body.key ?? "").trim();
  if (key.length < 20 || key.length > 200) return reply({ error: "Essa chave não parece válida." }, 400);
  const test = await el(key, "/v1/voices?page_size=1");
  if (test.status === 401) return reply({ error: "O ElevenLabs recusou essa chave. Confira se copiou inteira." }, 400);
  let info: { tier?: string; character_count?: number; character_limit?: number } = {};
  try { const sub = await el(key, "/v1/user/subscription"); if (sub.ok) info = await sub.json(); } catch { /* chave sem permissão de leitura do usuário */ }
  await db().from("mp_users").update({ eleven_key_enc: await sealAtRest(key, "eleven"), eleven_key_hint: maskKey(key) }).eq("id", u.id);
  await audit(u.id, "eleven.key.set");
  return reply({ ok: true, hint: maskKey(key), tier: info.tier ?? null, used: info.character_count ?? null, limit: info.character_limit ?? null });
});

export const DELETE = handle(async () => {
  const u = await apiUser(); if (u instanceof Response) return u;
  await db().from("mp_users").update({ eleven_key_enc: null, eleven_key_hint: null }).eq("id", u.id);
  await audit(u.id, "eleven.key.remove");
  return Response.json({ ok: true });
});
