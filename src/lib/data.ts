import "server-only";
import { db, getSetting } from "./db";

export type Plan = { id: string; slug: string; name: string; price_cents: number; prompts: number; badge: string | null; description: string; features: string[]; featured: boolean; active: boolean; sort: number };
export type PromptRow = {
  id: string; slug: string; number: number | null; title: string; category: string; tags: string[]; summary: string;
  palette: string[]; demo: string | null; duration_s: number | null; is_library: boolean; author_id: string | null;
  visibility: string; available: boolean; status: string; featured: boolean; rating_avg: number; rating_count: number; grabs: number; created_at: string;
  narration_mode: "ready" | "custom"; narration_audio: string | null; video_url: string | null; poster_url: string | null;
};
export const PROMPT_LIST_COLS = "id,slug,number,title,category,tags,summary,palette,demo,duration_s,is_library,author_id,visibility,available,status,featured,rating_avg,rating_count,grabs,created_at,narration_mode,narration_audio,video_url,poster_url";

export async function getPlans(all = false): Promise<Plan[]> {
  let q = db().from("mp_plans").select("*").order("sort");
  if (!all) q = q.eq("active", true);
  const { data } = await q;
  return (data ?? []) as Plan[];
}

export type SiteSettings = { announcement: string; heroTitle: string; heroAccent: string; heroSub: string; supportEmail: string; whatsapp: string };
export const DEFAULT_SITE: SiteSettings = {
  announcement: "Novo: 200 estilos de vídeo em JSON, prontos para o Claude",
  heroTitle: "Faça vídeos como estes",
  heroAccent: "em segundos.",
  heroSub: "Cole um JSON no Claude e receba um vídeo de motion design feito em código: cenas, legendas palavra a palavra, narração com emoção, trilha e efeitos. 200 estilos diferentes, do trailer de cinema ao cardápio cinético.",
  supportEmail: "", whatsapp: "",
};
export async function getSite(): Promise<SiteSettings> {
  return { ...DEFAULT_SITE, ...(await getSetting<Partial<SiteSettings>>("site", {})) };
}

export type Showcase = { id: string; title: string; style: string; demo: string | null; video_url: string | null; poster_url: string | null; prompt_slug: string | null; sort: number; active: boolean };
export async function getShowcase(all = false): Promise<Showcase[]> {
  let q = db().from("mp_showcase").select("*").order("sort");
  if (!all) q = q.eq("active", true);
  const { data } = await q;
  return (data ?? []) as Showcase[];
}

export async function libraryCategories(): Promise<{ category: string; n: number }[]> {
  const { data } = await db().from("mp_prompts").select("category").eq("is_library", true).eq("status", "active");
  const m = new Map<string, number>();
  for (const r of data ?? []) m.set(r.category, (m.get(r.category) ?? 0) + 1);
  return [...m].map(([category, n]) => ({ category, n }));
}

export const PAGE_SIZE = 24;
export function pageOf(v: string | undefined) { const n = Number(v); return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1; }
/** Limpa o texto de busca para usar em filtros ilike / or do PostgREST. */
export function searchTerm(q: string | undefined) { return (q ?? "").replace(/[%,()*\\]/g, " ").trim().slice(0, 60); }
