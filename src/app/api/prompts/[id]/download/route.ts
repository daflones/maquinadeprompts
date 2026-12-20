import { currentUser } from "@/lib/auth";
import { canRead, getPromptBySlugOrId } from "@/lib/prompts";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return new Response("Entre na sua conta.", { status: 401 });
  const p = await getPromptBySlugOrId((await params).id);
  if (!p || !(await canRead(u, p))) return new Response("Sem acesso.", { status: 403 });
  const isJson = (() => { try { JSON.parse(p.body); return true; } catch { return false; } })();
  return new Response(p.body, { headers: {
    "Content-Type": isJson ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
    "Content-Disposition": `attachment; filename="${p.slug}.${isJson ? "json" : "txt"}"`,
    "Cache-Control": "private, no-store",
  } });
}
