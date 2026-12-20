import { Sidebar } from "@/components/app/Sidebar";
import { ToastHost } from "@/components/ui/toast";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · Admin · Máquina de Prompts" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  return <div className="shell">
    <Sidebar user={u} admin />
    <main className="main">{children}</main>
    <ToastHost />
  </div>;
}
