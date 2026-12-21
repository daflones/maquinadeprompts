import { AppShell } from "@/components/app/AppShell";
import { DepthBackground } from "@/components/fx/DepthBackground";
import { ToastHost } from "@/components/ui/toast";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · Admin · Máquina de Prompts" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  return <>
    <DepthBackground variant="app" particles={30} />
    <AppShell user={u} admin>{children}</AppShell>
    <ToastHost />
  </>;
}
