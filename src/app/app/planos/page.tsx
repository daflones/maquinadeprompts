import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlans } from "@/lib/data";
import { PlanCheckout } from "@/components/checkout/PlanCheckout";
import { brl, dateTimeBR } from "@/lib/format";

export const metadata = { title: "Comprar créditos" };
const ST: Record<string, [string, string]> = { paid: ["Pago", "chip-ok"], pending: ["Pendente", ""], failed: ["Falhou", "chip-danger"], expired: ["Expirado", ""], cancelled: ["Cancelado", ""], refunded: ["Estornado", "chip-danger"] };

export default async function Page() {
  const u = await requireUser();
  const [plans, { data: orders }] = await Promise.all([getPlans(), db().from("mp_orders").select("id,plan_name,amount_cents,credits,method,status,created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(20)]);
  return <div className="flex flex-col gap-8" style={{ maxWidth: 1180 }}>
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="page-title">Comprar créditos</h1><p className="page-sub">Pagamento único. Cada crédito libera um estilo do acervo para sempre.</p></div>
      <div className="card stat" style={{ minWidth: 200 }}><small>Seu saldo</small><strong>{u.credits} créditos</strong></div>
    </header>
    <PlanCheckout plans={plans} />
    {(orders?.length ?? 0) > 0 && <section><h2 style={{ fontSize: 17, margin: "0 0 12px" }}>Suas compras</h2>
      <div className="table-wrap"><table className="table"><thead><tr><th>Data</th><th>Pacote</th><th>Valor</th><th>Forma</th><th>Créditos</th><th>Status</th></tr></thead>
        <tbody>{orders!.map((o) => <tr key={o.id}><td>{dateTimeBR(o.created_at)}</td><td>{o.plan_name}</td><td>{brl(o.amount_cents)}</td><td>{o.method === "pix" ? "PIX" : o.method === "card" ? "Cartão" : "Manual"}</td><td>+{o.credits}</td><td><span className={`chip ${ST[o.status]?.[1] ?? ""}`}>{ST[o.status]?.[0] ?? o.status}</span></td></tr>)}</tbody></table></div>
    </section>}
  </div>;
}
