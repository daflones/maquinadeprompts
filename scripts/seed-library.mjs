// Envia o acervo (data/library.json) para o banco. Atualiza pelo slug (idempotente).
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-library.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const items = JSON.parse(readFileSync(new URL("../data/library.json", import.meta.url), "utf8"));
const rows = items.map((it) => ({
  slug: it.slug, number: it.number, title: it.title, category: it.category, tags: it.tags,
  summary: it.summary, body: it.body, narration: it.narration, palette: it.palette, demo: it.demo,
  duration_s: it.duration_s, is_library: true, visibility: "private", status: "active",
  featured: [1, 13, 23, 41, 61, 71, 101, 141, 171, 181].includes(it.number), updated_at: new Date().toISOString(),
}));
for (let i = 0; i < rows.length; i += 25) {
  const { error } = await sb.from("mp_prompts").upsert(rows.slice(i, i + 25), { onConflict: "slug" });
  if (error) { console.error(error); process.exit(1); }
  process.stdout.write(".");
}
console.log("\nok", rows.length);
