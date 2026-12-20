import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Cliente do Supabase com service role. Só no servidor. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configurados");
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-client-info": "maquina-de-prompts" } },
  });
  return client;
}

export async function audit(actorId: string | null, action: string, target?: string, meta?: unknown) {
  await db().from("mp_audit").insert({ actor_id: actorId, action, target: target ?? null, meta: meta ?? null });
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data } = await db().from("mp_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

export async function setSetting(key: string, value: unknown) {
  await db().from("mp_settings").upsert({ key, value, updated_at: new Date().toISOString() });
}
