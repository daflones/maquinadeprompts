import { MAX_VIDEO_BYTES, isMp4 } from "@/lib/video";

export type PickedVideo = { file: File; url: string; poster: Blob | null; seconds: number };

/** Confere o arquivo no navegador e tira a capa de um quadro do próprio vídeo. Lança Error com texto para a pessoa. */
export async function readVideo(file: File): Promise<PickedVideo> {
  if (file.size > MAX_VIDEO_BYTES) throw new Error("O vídeo passa de 50 MB. Exporte uma versão mais leve e tente de novo.");
  if (!isMp4(new Uint8Array(await file.slice(0, 32).arrayBuffer()))) throw new Error("Envie o vídeo em .mp4.");
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.preload = "auto";
  const wait = (ev: string, ms: number) => new Promise<void>((ok, no) => {
    const t = setTimeout(() => no(new Error("timeout")), ms);
    v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true });
    v.addEventListener("error", () => { clearTimeout(t); no(new Error("error")); }, { once: true });
  });
  try {
    const ready = wait("loadeddata", 20_000); v.src = url; v.load(); await ready;
    if (!v.videoWidth) throw new Error("sem imagem");
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("Não consegui abrir esse vídeo. Exporte em MP4 (H.264) e tente de novo.");
  }
  const seconds = Number.isFinite(v.duration) ? v.duration : 0;
  let poster: Blob | null = null;
  try {
    // um pouco depois do começo: o primeiro quadro costuma ser preto
    const seeked = wait("seeked", 8000); v.currentTime = Math.min(1.5, seconds / 3); await seeked;
    const k = Math.min(1, 720 / v.videoWidth); const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    poster = await new Promise((ok) => c.toBlob(ok, "image/jpeg", .82));
  } catch { /* sem capa: o card mostra o próprio vídeo */ }
  v.removeAttribute("src"); v.load();
  return { file, url, poster, seconds };
}

function put(url: string, body: Blob, type: string, onProgress?: (p: number) => void) {
  return new Promise<void>((ok, no) => {
    const x = new XMLHttpRequest(); x.open("PUT", url);
    x.setRequestHeader("Content-Type", type); x.setRequestHeader("Cache-Control", "max-age=31536000");
    if (onProgress) x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100)); };
    x.onload = () => x.status < 300 ? ok() : no(new Error("O envio do vídeo falhou. Tente de novo."));
    x.onerror = () => no(new Error("A conexão caiu durante o envio do vídeo. Tente de novo."));
    x.send(body);
  });
}

/** Envia o vídeo e a capa de um prompt já criado. */
export async function uploadVideo(id: string, p: PickedVideo, onProgress: (p: number) => void) {
  const api = async (method: string, body?: unknown) => {
    const r = await fetch(`/api/prompts/${id}/video`, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ?? "O envio do vídeo falhou. Tente de novo.");
    return d;
  };
  const s = await api("POST") as { v: string; video: string; poster: string };
  if (p.poster) await put(s.poster, p.poster, "image/jpeg").catch(() => {});
  await put(s.video, p.file, "video/mp4", onProgress);
  await api("PUT", { v: s.v });
}
export async function deleteVideo(id: string) {
  const r = await fetch(`/api/prompts/${id}/video`, { method: "DELETE" });
  if (!r.ok) throw new Error("Não deu para remover o vídeo. Tente de novo.");
}
