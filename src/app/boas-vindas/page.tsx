import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getShowcase } from "@/lib/data";
import { hasLibrary } from "@/lib/prompts";
import { DepthBackground } from "@/components/fx/DepthBackground";
import { Onboarding } from "@/components/onboarding/Onboarding";

export const dynamic = "force-dynamic";
export const metadata = { title: "Boas-vindas" };

export default async function Page({ searchParams }: { searchParams: Promise<{ rever?: string; plano?: string }> }) {
  const u = await requireUser();
  const { rever, plano } = await searchParams;
  if (u.onboarded_at && !rever) redirect("/app");
  const shows = await getShowcase();
  const videos = shows.filter((s) => s.video_url).map((s) => ({ url: s.video_url!, poster: s.poster_url, title: s.title }));
  return <>
    <DepthBackground variant="landing" particles={60} />
    <Onboarding name={u.name} access={hasLibrary(u)} hasKey={!!u.eleven_key_hint} videos={videos} plano={plano ?? null} replay={!!rever} />
  </>;
}
