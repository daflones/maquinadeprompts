import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { CheckoutReturn } from "@/components/checkout/CheckoutReturn";
import { DepthBackground } from "@/components/fx/DepthBackground";
import { Intro } from "@/components/fx/Intro";
import { ToastHost } from "@/components/ui/toast";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  if (!u.onboarded_at) redirect("/boas-vindas");
  return <>
    <DepthBackground variant="app" particles={40} />
    <AppShell user={u}>{children}</AppShell>
    <Intro kind="login" name={u.name} />
    <CheckoutReturn />
    <ToastHost />
  </>;
}
