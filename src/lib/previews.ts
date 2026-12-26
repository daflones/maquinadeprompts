import type { PromptRow } from "./data";

/** Prévias dos estilos MQ-001 a MQ-200: public/previews/NNN.mp4 (8 s) e NNN.webp (capa). */
const LAST = 200;
/** Os arquivos têm cache longo (next.config.ts): ao trocar uma prévia, aumente a versão. */
const VERSION = 1;

type Media = Pick<PromptRow, "is_library" | "number" | "video_url" | "poster_url">;

/** Vídeo e capa para exibir. O que estiver salvo no prompt vale mais que a prévia do estilo. */
export function previewOf(p: Media): { video: string | null; poster: string | null; sample: boolean } {
  if (p.video_url || !p.is_library || !p.number || p.number > LAST) return { video: p.video_url, poster: p.poster_url, sample: false };
  const base = `/previews/${String(p.number).padStart(3, "0")}`;
  return { video: `${base}.mp4?v=${VERSION}`, poster: p.poster_url ?? `${base}.webp?v=${VERSION}`, sample: true };
}
