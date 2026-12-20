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

export async function hasUnlock(userId: string, promptId: string) {
  const { data } = await db().from("mp_unlocks").select("prompt_id").eq("user_id", userId).eq("prompt_id", promptId).maybeSingle();
  return !!data;
}

/** Quem pode ver o JSON completo. */
export async function canRead(user: User, p: FullPrompt | PromptRow): Promise<boolean> {
  if (user.role === "admin" || p.author_id === user.id) return true;
  if (p.status !== "active") return false;
  if (await hasUnlock(user.id, p.id)) return true;
  if (!p.is_library && p.visibility === "community" && p.available) return true;
  return false;
}

export async function unlockedIds(userId: string): Promise<Set<string>> {
  const { data } = await db().from("mp_unlocks").select("prompt_id").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.prompt_id as string));
}
