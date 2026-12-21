import { requireUser } from "@/lib/auth";
import { canRead, getPromptBySlugOrId } from "@/lib/prompts";
import { NarrationStudio, type Source } from "@/components/app/NarrationStudio";

export const metadata = { title: "Narração ElevenLabs" };

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const u = await requireUser();
  const { p } = await searchParams;
  let initial: Source | null = null;
  if (p) {
    const row = await getPromptBySlugOrId(p);
    if (row && await canRead(u, row)) {
      const n = row.narration as { falas?: unknown[] } | null;
      initial = { id: row.id, slug: row.slug, title: row.title, category: row.category, number: row.number, origin: row.is_library ? "acervo" : row.author_id === u.id ? "meus" : "comunidade", mine: row.author_id === u.id || (u.role === "admin" && row.is_library), narration: row.narration as Source["narration"], falas: n?.falas?.length ?? 0, ready: !!row.narration_audio, palette: row.palette };
    }
  }
  return <div className="flex flex-col gap-5">
    <header className="hero-card">
      <span className="eyebrow">Estúdio de voz</span>
      <h1 className="page-title" style={{ marginTop: 10 }}>Narração <span className="serif grad-text" style={{ fontStyle: "italic", fontWeight: 400 }}>ElevenLabs</span></h1>
      <p className="page-sub" style={{ maxWidth: 720 }}>Escolha um prompt (do acervo, da comunidade ou criado por você) e as falas entram sozinhas. Troque pelo que quiser, escolha a voz ouvindo a prévia e gere o .mp3 com o tempo de cada palavra. Se o prompt é seu, salve as falas nele ou use o áudio como narração pronta.</p>
    </header>
    <NarrationStudio initial={initial} hasKey={!!u.eleven_key_hint} />
  </div>;
}
