import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle } from "@/lib/api";
import { pageOf, searchTerm } from "@/lib/data";
import { collection, collectionFilter } from "@/lib/prompts";

const SIZE = 12;
type P = { id: string; slug: string; title: string; category: string; number: number | null; is_library: boolean; author_id: string | null; narration: unknown; narration_mode: string; narration_audio: string | null; palette: string[]; status: string };

/** Prompts da coleção da pessoa para puxar as falas. scope: all | acervo | comunidade | meus. Com ?slug= devolve um só. */
export const GET = handle(async (req: Request) => {
  const u = await apiUser(); if (u instanceof Response) return u;
  const sp = new URL(req.url).searchParams;
  const scope = sp.get("scope") ?? "all"; const q = searchTerm(sp.get("q") ?? ""); const page = pageOf(sp.get("page") ?? "1");
  const cols = "id,slug,title,category,number,is_library,author_id,narration,narration_mode,narration_audio,palette,status";
  const { all, src } = await collection(u);
  const ids = [...src].filter(([, s]) => scope === "all" || (scope === "acervo" ? s === "purchase" || s === "admin" : scope === "meus" ? s === "author" : s === "community")).map(([id]) => id);
  const slug = sp.get("slug");
  if (slug) {
    const { data } = await db().from("mp_prompts").select(cols).eq("slug", slug).maybeSingle();
    const ok = data && (src.has(data.id) || (all && data.is_library && data.status === "active") || u.role === "admin");
    return Response.json({ item: ok ? shape(data as P, u.id) : null });
  }
  const mine = collectionFilter(ids, all && (scope === "all" || scope === "acervo"));
  if (!mine) return Response.json({ items: [], total: 0, page, pages: 1 });
  let qb = db().from("mp_prompts").select(cols, { count: "exact" }).or(mine).neq("status", "removed");
  if (q) qb = qb.ilike("title", `%${q}%`);
  const { data, count } = await qb.order("is_library").order("title").range((page - 1) * SIZE, page * SIZE - 1);
  return Response.json({ items: (data ?? []).map((r) => shape(r as P, u.id)), total: count ?? 0, page, pages: Math.max(1, Math.ceil((count ?? 0) / SIZE)) });
});

function shape(r: P, me: string) {
  const n = r.narration as { falas?: unknown[] } | null;
  return { id: r.id, slug: r.slug, title: r.title, category: r.category, number: r.number, origin: r.is_library ? "acervo" : r.author_id === me ? "meus" : "comunidade", mine: r.author_id === me, narration: r.narration, falas: n?.falas?.length ?? 0, ready: !!r.narration_audio, palette: r.palette };
}
