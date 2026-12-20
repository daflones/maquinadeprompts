import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { libraryCategories } from "@/lib/data";
import { AdminPromptForm } from "@/components/admin/PromptAdmin";

export const metadata = { title: "Editar prompt" };
const BLANK = { title: "", category: "", tags: [], summary: "", body: "", palette: ["#101016", "#ff6a1a", "#ffb13d", "#8b5cf6"], demo: null, duration_s: 20, is_library: true, visibility: "private", available: true, status: "active", featured: false, number: null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cats = (await libraryCategories()).map((c) => c.category);
  let init: typeof BLANK & { id?: string; slug?: string; author?: string | null } = BLANK;
  if (id !== "novo") {
    if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
    const { data } = await db().from("mp_prompts").select("id,slug,number,title,category,tags,summary,body,palette,demo,duration_s,is_library,visibility,available,status,featured,u:mp_users!mp_prompts_author_id_fkey(email)").eq("id", id).maybeSingle();
    if (!data) notFound();
    const { u, ...rest } = data as typeof data & { u: { email: string } | null };
    init = { ...rest, palette: (rest.palette ?? []) as string[], author: u?.email ?? null };
  }
  return <div className="flex flex-col gap-5">
    <Link href={init.is_library ? "/admin/acervo" : "/admin/comunidade"} className="muted flex items-center gap-1.5" style={{ fontSize: 13 }}><ArrowLeft size={14} />Voltar</Link>
    <header><h1 className="page-title">{init.id ? init.title : "Adicionar prompt ao acervo"}</h1><p className="page-sub">{init.id ? `${init.slug}${init.author ? ` · criado por ${init.author}` : ""}` : "Cole o JSON do vídeo. As falas em narracao.falas viram o roteiro do estúdio de voz."}</p></header>
    <AdminPromptForm init={init} categories={cats.length ? cats : ["Cinema e trailers"]} />
  </div>;
}
