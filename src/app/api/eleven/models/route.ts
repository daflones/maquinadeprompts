import { apiUser } from "@/lib/auth";
import { el, userElevenKey } from "@/lib/eleven";
import { fail, handle } from "@/lib/api";

const FALLBACK = [
  { id: "eleven_v3", name: "Eleven v3 (emoção com tags)" },
  { id: "eleven_multilingual_v2", name: "Multilingual v2 (estável)" },
  { id: "eleven_flash_v2_5", name: "Flash v2.5 (rápido e barato)" },
];

export const GET = handle(async () => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const key = await userElevenKey(u.id);
  if (!key) return fail("Conecte sua chave do ElevenLabs no perfil.", 412);
  const res = await el(key, "/v1/models");
  if (!res.ok) return Response.json({ models: FALLBACK });
  const list = await res.json() as { model_id: string; name: string; can_do_text_to_speech?: boolean; languages?: { language_id: string }[] }[];
  const models = list.filter((m) => m.can_do_text_to_speech !== false && (m.languages ?? []).some((l) => l.language_id === "pt") && !/sts|music|ttv/i.test(m.model_id))
    .map((m) => ({ id: m.model_id, name: m.name }));
  return Response.json({ models: models.length ? models : FALLBACK });
});
