import "server-only";
import { db } from "./db";
import type { User } from "./auth";
import { PROMPT_LIST_COLS, type PromptRow } from "./data";

export type FullPrompt = PromptRow & { body: string; narration: unknown; author?: { name: string; avatar_hue: number } | null };

export async function getPromptBySlugOrId(key: string): Promise<FullPrompt | null> {
  const isUuid = /^[0-9a-f-]{36}$/i.test(key);
  const { data } = await db().from("mp_prompts").select(`${PROMPT_LIST_COLS},body,narration,author:mp_users!mp_prompts_author_id_fkey(name,avatar_hue)`)
    .eq(isUuid ? "id" : "slug", key).maybeSingle();
  return (data as unknown as FullPrompt) ?? null;
}

/** Quem pagou (ou é admin) usa todos os prompts do acervo, inclusive os que entrarem depois, e participa da comunidade. */
export const hasLibrary = (u: User) => u.full_access || u.role === "admin";

export const COMMUNITY_LOCKED = "A comunidade faz parte do acesso total. Libere o seu para publicar, pegar, avaliar e comentar.";

export async function hasUnlock(userId: string, promptId: string) {
  const { data } = await db().from("mp_unlocks").select("prompt_id").eq("user_id", userId).eq("prompt_id", promptId).maybeSingle();
  return !!data;
}

/** Quem pode ver o JSON completo. */
export async function canRead(user: User, p: FullPrompt | PromptRow): Promise<boolean> {
  if (user.role === "admin" || p.author_id === user.id) return true;
  if (p.status !== "active") return false;
  if (p.is_library) return user.full_access || hasUnlock(user.id, p.id);
  if (!user.full_access) return false; // a comunidade faz parte do acesso pago
  if (await hasUnlock(user.id, p.id)) return true;
  return p.visibility === "community" && p.available;
}

/** Coleção da pessoa: o que pegou, criou ou recebeu, e se o acervo inteiro está liberado. */
export async function collection(u: User): Promise<{ all: boolean; src: Map<string, string> }> {
  const { data } = await db().from("mp_unlocks").select("prompt_id,source").eq("user_id", u.id).order("created_at", { ascending: false });
  const all = hasLibrary(u);
  return { all, src: new Map((data ?? []).filter((r) => all || r.source !== "community").map((r) => [r.prompt_id as string, r.source as string])) };
}

const LIB = "and(is_library.eq.true,status.eq.active)";
/** Filtro `or` do PostgREST para a coleção. Com o acervo liberado, não lista os ids dele um a um
    (a URL ficaria grande demais). null = coleção vazia. */
export function collectionFilter(ids: string[], library: boolean): string | null {
  const parts = [library ? LIB : "", ids.length ? `id.in.(${ids.slice(0, 180).join(",")})` : ""].filter(Boolean);
  return parts.length ? parts.join(",") : null;
}
