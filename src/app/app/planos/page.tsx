import Link from "next/link";
import { Unlock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlans } from "@/lib/data";
import { PlanCheckout } from "@/components/checkout/PlanCheckout";
import { brl, dateTimeBR } from "@/lib/format";

export const metadata = { title: "Acesso total" };
const ST: Record<string, [string, string]> = { paid: ["Pago", "chip-ok"], pending: ["Pendente", ""], failed: ["Falhou", "chip-danger"], expired: ["Expirado", ""], cancelled: ["Cancelado", ""], refunded: ["Estornado", "chip-danger"] };

export default async function Page() {
  const u = await requireUser();
  const [plans, { data: orders }] = await Promise.all([getPlans(), db().from("mp_orders").select("id,plan_name,amount_cents,method,status,created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(20)]);
  return <div className="flex flex-col gap-8" style={{ maxWidth: 1180 }}>
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="page-title">Acesso total</h1><p className="page-sub">{u.full_access ? "Todos os prompts do acervo estão liberados na sua conta." : "Pague uma vez e use todos os prompts do acervo. Sem mensalidade."}</p></div>
    </header>
    {u.full_access ? <div className="card card-pad flex flex-wrap items-center gap-4" style={{ maxWidth: 620 }}>
      <span className="plan-icon"><Unlock size={20} /></span><strong style={{ flex: 1, minWidth: 180 }}>Seu acesso está ativo</strong>
      <Link href="/app/loja" className="btn btn-primary">Abrir o acervo</Link></div>
      : <PlanCheckout plans={plans} />}
    {(orders?.length ?? 0) > 0 && <section><h2 style={{ fontSize: 17, margin: "0 0 12px" }}>Suas compras</h2>
      <div className="table-wrap"><table className="table"><thead><tr><th>Data</th><th>Plano</th><th>Valor</th><th>Forma</th><th>Status</th></tr></thead>
        <tbody>{orders!.map((o) => <tr key={o.id}><td>{dateTimeBR(o.created_at)}</td><td>{o.plan_name}</td><td>{brl(o.amount_cents)}</td><td>{o.method === "pix" ? "PIX" : o.method === "card" ? "Cartão" : "Manual"}</td><td><span className={`chip ${ST[o.status]?.[1] ?? ""}`}>{ST[o.status]?.[0] ?? o.status}</span></td></tr>)}</tbody></table></div>
    </section>}
  </div>;
}
