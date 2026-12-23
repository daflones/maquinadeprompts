import { z } from "zod";

export const PromptInput = z.object({
  title: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60),
  summary: z.string().trim().max(400).default(""),
  body: z.string().min(20).max(200_000),
  palette: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(4).default([]),
  visibility: z.enum(["private", "community"]).default("community"),
  available: z.boolean().default(true),
  duration_s: z.number().int().min(3).max(600).nullable().optional(),
  narration_mode: z.enum(["ready", "custom"]).optional(),
});

export const FalaInput = z.object({ id: z.string().trim().min(1).max(20), texto: z.string().trim().min(1).max(2000), pausa_depois_s: z.number().min(0).max(10).optional() });
export const NarrationInput = z.object({ falas: z.array(FalaInput).min(1).max(60), narration_mode: z.enum(["ready", "custom"]).optional() });

/** Grava as falas dentro do JSON do vídeo (narracao.falas), preservando cena e o resto. */
export function bodyWithFalas(body: string, falas: { id: string; texto: string; pausa_depois_s?: number }[]): string | null {
  try {
    const j = JSON.parse(body) as Record<string, unknown> & { narracao?: Record<string, unknown> & { falas?: unknown[] } };
    const old = Array.isArray(j.narracao?.falas) ? j.narracao!.falas as Record<string, unknown>[] : [];
    const byId = new Map(old.filter((o) => o && typeof o === "object").map((o) => [String(o.id), o]));
    const next = falas.map((f) => ({ ...(byId.get(f.id) ?? {}), id: f.id, texto: f.texto, ...(f.pausa_depois_s !== undefined ? { pausa_depois_s: f.pausa_depois_s } : {}) }));
    j.narracao = { ...(j.narracao ?? {}), falas: next };
    return JSON.stringify(j, null, 2);
  } catch { return null; }
}

export const PlanInput = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/),
  name: z.string().trim().min(2).max(60),
  price_cents: z.number().int().min(100).max(10_000_000),
  prompts: z.number().int().min(1).max(100_000).default(200),
  badge: z.string().trim().max(40).nullable().default(null),
  description: z.string().trim().max(300).default(""),
  features: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  sort: z.number().int().min(0).max(999).default(0),
});

export const AdminPromptInput = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,90}$/).optional(),
  number: z.number().int().min(1).max(100_000).nullable().optional(),
  category: z.string().trim().min(2).max(60),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  summary: z.string().trim().max(400).default(""),
  body: z.string().min(20).max(400_000),
  palette: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(4).default([]),
  demo: z.string().trim().max(40).nullable().optional(),
  duration_s: z.number().int().min(3).max(600).nullable().optional(),
  is_library: z.boolean().default(true),
  visibility: z.enum(["private", "community"]).default("private"),
  available: z.boolean().default(true),
  status: z.enum(["active", "hidden", "removed"]).default("active"),
  featured: z.boolean().default(false),
  narration_mode: z.enum(["ready", "custom"]).optional(),
  video_url: z.string().trim().max(500).nullable().optional(),
  poster_url: z.string().trim().max(500).nullable().optional(),
});

export const ShowcaseInput = z.object({
  title: z.string().trim().min(2).max(80),
  style: z.string().trim().max(80).default(""),
  demo: z.string().trim().max(40).nullable().default(null),
  video_url: z.string().trim().max(500).refine((v) => v.startsWith("/") || /^https?:\/\//.test(v), "URL inválida").nullable().default(null),
  poster_url: z.string().trim().max(500).refine((v) => v.startsWith("/") || /^https?:\/\//.test(v), "URL inválida").nullable().default(null),
  prompt_slug: z.string().trim().max(90).nullable().default(null),
  sort: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

/** Tira do JSON do vídeo as falas da narração (para o estúdio ElevenLabs). */
export function narrationFromBody(body: string): { falas: { id: string; texto: string; pausa_depois_s?: number }[]; voz?: unknown; voice_settings?: unknown } | null {
  try {
    const j = JSON.parse(body) as { narracao?: { falas?: unknown; voz?: unknown; voice_settings?: unknown } };
    const raw = j?.narracao?.falas;
    if (!Array.isArray(raw)) return null;
    const falas = raw.map((f: unknown, i: number) => {
      if (typeof f === "string") return { id: `f${i + 1}`, texto: f };
      const o = (f ?? {}) as { id?: unknown; texto?: unknown; text?: unknown; pausa_depois_s?: unknown };
      return { id: String(o.id ?? `f${i + 1}`), texto: String(o.texto ?? o.text ?? ""), ...(typeof o.pausa_depois_s === "number" ? { pausa_depois_s: o.pausa_depois_s } : {}) };
    }).filter((f) => f.texto.trim());
    return falas.length ? { falas, voz: j.narracao?.voz, voice_settings: j.narracao?.voice_settings } : null;
  } catch { return null; }
}

export const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 50);
