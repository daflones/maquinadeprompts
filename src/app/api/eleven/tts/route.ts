import { apiUser, rateLimit } from "@/lib/auth";
import { db } from "@/lib/db";
import { el, userElevenKey } from "@/lib/eleven";
import { readEnvelope } from "@/lib/mq/server";
import { fail, handle } from "@/lib/api";

export const maxDuration = 120;

type Body = { text?: string; voice_id?: string; model_id?: string; voice_settings?: Record<string, number | boolean>; prompt_id?: string | null; previous_text?: string; next_text?: string };

export const POST = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  if (!rateLimit(`tts:${u.id}`, 30, 10 * 60_000)) return fail("Muitas gerações seguidas. Espere alguns minutos.", 429);
  const { body, reply } = await readEnvelope<Body>(req);
  const text = (body.text ?? "").trim();
  if (!text || text.length > 5000) return reply({ error: "O texto precisa ter entre 1 e 5000 caracteres." }, 400);
  if (!/^[a-zA-Z0-9]{10,40}$/.test(body.voice_id ?? "")) return reply({ error: "Escolha uma voz." }, 400);
  const key = await userElevenKey(u.id);
  if (!key) return reply({ error: "Conecte sua chave do ElevenLabs no perfil." }, 412);
  const s = body.voice_settings ?? {};
  const res = await el(key, `/v1/text-to-speech/${body.voice_id}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    body: JSON.stringify({
      text, model_id: body.model_id || "eleven_v3", language_code: "pt",
      voice_settings: { stability: Number(s.stability ?? 0.4), similarity_boost: Number(s.similarity_boost ?? 0.8), style: Number(s.style ?? 0.3), use_speaker_boost: s.use_speaker_boost !== false, speed: Number(s.speed ?? 1) },
      ...(body.previous_text ? { previous_text: body.previous_text.slice(0, 1000) } : {}),
      ...(body.next_text ? { next_text: body.next_text.slice(0, 1000) } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: { message?: string; status?: string } | { msg?: string }[] };
    const d = err.detail;
    const msg = Array.isArray(d) ? d[0]?.msg : d?.message;
    const friendly = res.status === 401 ? "Sua chave do ElevenLabs foi recusada." : res.status === 429 ? "O ElevenLabs está limitando pedidos. Tente em instantes." : /quota|credits/i.test(msg ?? "") ? "Seus créditos do ElevenLabs acabaram." : msg ?? "O ElevenLabs não conseguiu gerar o áudio.";
    return reply({ error: friendly }, 502);
  }
  const data = await res.json() as { audio_base64: string; alignment: unknown; normalized_alignment: unknown };
  await db().from("mp_narrations").insert({ user_id: u.id, prompt_id: body.prompt_id || null, voice_id: body.voice_id, model: body.model_id ?? "eleven_v3", chars: text.length });
  return reply({ audio: data.audio_base64, alignment: data.alignment ?? data.normalized_alignment });
});
