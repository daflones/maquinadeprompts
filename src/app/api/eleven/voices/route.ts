import { apiUser } from "@/lib/auth";
import { el, userElevenKey } from "@/lib/eleven";
import { fail, handle } from "@/lib/api";

type V = { voice_id: string; name: string; category?: string; preview_url?: string; labels?: Record<string, string>; description?: string; verified_languages?: { language: string; accent?: string; preview_url?: string }[] };

export const GET = handle(async () => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const key = await userElevenKey(u.id);
  if (!key) return fail("Conecte sua chave do ElevenLabs no perfil.", 412);
  const res = await el(key, "/v2/voices?page_size=100&include_total_count=false");
  if (!res.ok) return fail(res.status === 401 ? "Sua chave do ElevenLabs foi recusada. Atualize no perfil." : "Não consegui listar as vozes agora.", 502);
  const data = await res.json() as { voices: V[] };
  let sub: { character_count?: number; character_limit?: number; tier?: string } = {};
  try { const r = await el(key, "/v1/user/subscription"); if (r.ok) sub = await r.json(); } catch { /* opcional */ }
  return Response.json({
    voices: data.voices.map((v) => {
      const pt = v.verified_languages?.find((l) => l.language === "pt");
      return { id: v.voice_id, name: v.name, category: v.category ?? "", preview: pt?.preview_url ?? v.preview_url ?? null, pt: !!pt, accent: pt?.accent ?? v.labels?.accent ?? "", gender: v.labels?.gender ?? "", age: v.labels?.age ?? "", use: v.labels?.use_case ?? v.labels?.["use case"] ?? "", description: v.description ?? v.labels?.description ?? "" };
    }),
    quota: { used: sub.character_count ?? null, limit: sub.character_limit ?? null, tier: sub.tier ?? null },
  }, { headers: { "Cache-Control": "private, max-age=60" } });
});
