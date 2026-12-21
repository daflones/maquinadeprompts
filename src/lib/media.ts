import "server-only";
import { db } from "./db";

/** Arquivos privados (narrações .mp3 dos prompts). Acesso só por URL assinada depois da checagem de permissão. */
export const MEDIA_BUCKET = "mp-media";
export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

export async function putAudio(path: string, bytes: ArrayBuffer, type = "audio/mpeg") {
  const { error } = await db().storage.from(MEDIA_BUCKET).upload(path, bytes, { contentType: type, upsert: true, cacheControl: "3600" });
  if (error) throw error;
}
export async function removeMedia(path: string) {
  await db().storage.from(MEDIA_BUCKET).remove([path]);
}
export async function signedUrl(path: string, seconds = 600, download?: string) {
  const { data, error } = await db().storage.from(MEDIA_BUCKET).createSignedUrl(path, seconds, download ? { download } : undefined);
  if (error) throw error;
  return data.signedUrl;
}
/** Confere os primeiros bytes: MP3 (ID3 ou frame sync), WAV ou M4A. */
export function audioKind(b: Uint8Array): { ext: string; type: string } | null {
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return { ext: "mp3", type: "audio/mpeg" };
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return { ext: "mp3", type: "audio/mpeg" };
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return { ext: "wav", type: "audio/wav" };
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return { ext: "m4a", type: "audio/mp4" };
  return null;
}
