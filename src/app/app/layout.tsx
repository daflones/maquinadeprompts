import { Sidebar } from "@/components/app/Sidebar";
import { CheckoutReturn } from "@/components/checkout/CheckoutReturn";
import { ToastHost } from "@/components/ui/toast";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return <div className="shell">
    <Sidebar user={u} />
    <main className="main">{children}</main>
    <CheckoutReturn />
    <ToastHost />
  </div>;
}
