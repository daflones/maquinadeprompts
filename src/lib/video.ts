/** Regras do vídeo pronto que valem no navegador e no servidor. */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** MP4 começa com a caixa ftyp. O .mov ("qt  ") e o .m4a ("M4A ") usam a mesma caixa, mas não servem aqui. */
export function isMp4(b: Uint8Array): boolean {
  const at = (i: number) => String.fromCharCode(...b.slice(i, i + 4));
  return b.length >= 12 && at(4) === "ftyp" && !["qt  ", "M4A ", "M4B "].includes(at(8));
}
