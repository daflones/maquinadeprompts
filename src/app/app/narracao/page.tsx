import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { NarrationStudio } from "@/components/app/NarrationStudio";

export const metadata = { title: "Narração ElevenLabs" };

type Row = { id: string; slug: string; title: string; narration: unknown };

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const u = await requireUser();
  const { p } = await searchParams;
  const { data } = await db().from("mp_unlocks")
    .select("created_at,p:mp_prompts(id,slug,title,narration,status)")
    .eq("user_id", u.id).order("created_at", { ascending: false });
  const seen = new Set<string>();
  const sources = (data ?? [])
    .map((r) => r.p as unknown as (Row & { status: string }) | null)
    .filter((x): x is Row & { status: string } => !!x && x.status !== "removed" && !seen.has(x.id) && !!seen.add(x.id))
    .map(({ id, slug, title, narration }) => ({ id, slug, title, narration: narration as never }));
  return <div className="flex flex-col gap-6">
    <header><h1 className="page-title">Narração ElevenLabs</h1>
      <p className="page-sub">Escolha a voz, ouça a prévia e gere o .mp3 com os tempos de cada palavra. Depois envie o .mp3, o arquivo de tempos e o JSON ao Claude: ele mixa tudo no vídeo.</p></header>
    <NarrationStudio sources={sources} initial={p && sources.some((s) => s.slug === p) ? p : null} hasKey={!!u.eleven_key_hint} />
  </div>;
}
