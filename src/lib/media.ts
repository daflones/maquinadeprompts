import "server-only";
import { db } from "./db";
import { MAX_VIDEO_BYTES, isMp4 } from "./video";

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

/* ---------------- Vídeo pronto dos prompts da comunidade ----------------
 * O navegador envia direto ao bucket por URL assinada (o arquivo não passa pelo app).
 * O caminho sai do id do prompt + versão, e a versão fica em mp_prompts.video_url. */
export const VIDEO_BUCKET = "mp-videos";
const POSTER_MAX_BYTES = 2 * 1024 * 1024;
export const videoPath = (id: string, v: string) => `${id}/${v}.mp4`;
export const posterPath = (id: string, v: string) => `${id}/${v}.jpg`;
export const videoUrls = (id: string, v: string, poster: boolean) => ({ video_url: `/api/prompts/${id}/video?v=${v}`, poster_url: poster ? `/api/prompts/${id}/video?poster=1&v=${v}` : null });
/** Versão guardada na URL, ou null quando o vídeo não foi enviado por aqui (ex.: arquivo do site). */
export const videoVersion = (id: string, url: string | null) => url?.match(new RegExp(`^/api/prompts/${id}/video\\?v=(\\d{10,16})$`))?.[1] ?? null;

let bucketReady = false;
/** Cria o bucket privado na primeira vez. O próprio storage barra tamanho e formato errados. */
async function ensureVideoBucket() {
  if (bucketReady) return;
  const s = db().storage;
  const { data } = await s.getBucket(VIDEO_BUCKET);
  if (!data) {
    const opts = { public: false, allowedMimeTypes: ["video/mp4", "image/jpeg"] };
    let { error } = await s.createBucket(VIDEO_BUCKET, { ...opts, fileSizeLimit: MAX_VIDEO_BYTES });
    // se o limite geral do servidor for menor que o nosso, vale o dele
    if (error && /size/i.test(error.message)) ({ error } = await s.createBucket(VIDEO_BUCKET, opts));
    if (error && !/exist/i.test(error.message)) throw error;
  }
  bucketReady = true;
}
export async function signVideoUpload(id: string, v: string) {
  await ensureVideoBucket();
  const b = db().storage.from(VIDEO_BUCKET);
  const [a, c] = await Promise.all([b.createSignedUploadUrl(videoPath(id, v)), b.createSignedUploadUrl(posterPath(id, v))]);
  if (a.error) throw a.error;
  if (c.error) throw c.error;
  return { video: a.data.signedUrl, poster: c.data.signedUrl };
}
export async function signedVideo(path: string, seconds: number) {
  const { data, error } = await db().storage.from(VIDEO_BUCKET).createSignedUrl(path, seconds);
  if (error) return null;
  return data.signedUrl;
}
export async function removeVideo(id: string, v: string) {
  await db().storage.from(VIDEO_BUCKET).remove([videoPath(id, v), posterPath(id, v)]);
}
async function head(path: string): Promise<{ bytes: Uint8Array; size: number } | null> {
  const url = await signedVideo(path, 60); if (!url) return null;
  const stop = new AbortController();
  const r = await fetch(url, { headers: { Range: "bytes=0-31" }, cache: "no-store", signal: stop.signal });
  if (!r.ok || !r.body) return null;
  const size = Number(r.headers.get("content-range")?.split("/")[1] ?? r.headers.get("content-length") ?? 0);
  const reader = r.body.getReader(); const { value } = await reader.read();
  reader.closed.catch(() => {}); stop.abort(); // sem esperar o resto: cancel() no fetch do Next nunca resolve
  return value ? { bytes: value.slice(0, 32), size } : null;
}
/** Confere o que chegou ao bucket: MP4 de verdade (e não .mov ou áudio) e capa JPEG. */
export async function checkUploadedVideo(id: string, v: string): Promise<{ ok: boolean; poster: boolean; size: number }> {
  const [vid, pos] = await Promise.all([head(videoPath(id, v)), head(posterPath(id, v))]);
  return {
    ok: !!vid && vid.size <= MAX_VIDEO_BYTES && isMp4(vid.bytes), size: vid?.size ?? 0,
    poster: !!pos && pos.size <= POSTER_MAX_BYTES && pos.bytes[0] === 0xff && pos.bytes[1] === 0xd8 && pos.bytes[2] === 0xff,
  };
}
