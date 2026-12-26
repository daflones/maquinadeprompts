import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { libraryCategories } from "@/lib/data";
import { getPromptBySlugOrId, hasLibrary } from "@/lib/prompts";
import { PromptForm } from "@/components/prompts/PromptForm";

export const metadata = { title: "Criar prompt" };
export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const u = await requireUser();
  const { edit } = await searchParams;
  const cats = (await libraryCategories()).map((c) => c.category);
  let init;
  if (edit) {
    const p = await getPromptBySlugOrId(edit);
    if (!p || (p.author_id !== u.id && u.role !== "admin")) notFound();
    init = { id: p.id, title: p.title, category: p.category, summary: p.summary, body: p.body, palette: p.palette, visibility: p.visibility, available: p.available, duration_s: p.duration_s, narration_mode: p.narration_mode, video_url: p.video_url, poster_url: p.poster_url, community: !p.is_library };
  }
  return <div className="flex flex-col gap-6">
    <header><h1 className="page-title">{init ? "Editar prompt" : "Criar prompt"}</h1><p className="page-sub">Escreva seu próprio JSON de vídeo (ou comece pelo modelo) e publique na comunidade se quiser.</p></header>
    <PromptForm init={init} categories={cats} access={hasLibrary(u)} />
  </div>;
}
