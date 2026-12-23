import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusChip } from "@/components/admin/StatusChip";
import { ManualCredit, OrderActions } from "@/components/admin/Orders";

export const metadata = { title: "Pagamentos" };
const PER = 50;

export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string; p?: string }> }) {
  const { s = "", p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  let q = db().from("mp_orders").select("id,plan_name,amount_cents,credits,method,provider,provider_ref,status,created_at,paid_at,u:mp_users(email,name)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (s) q = q.eq("status", s);
  const [{ data, count }, { data: paid }] = await Promise.all([q, db().from("mp_orders").select("amount_cents,method").eq("status", "paid").limit(10000)]);
  const sum = (m?: string) => (paid ?? []).filter((o) => !m || o.method === m).reduce((t, o) => t + o.amount_cents, 0);
  const tabs: [string, string][] = [["", "Todos"], ["paid", "Pagos"], ["pending", "Pendentes"], ["failed", "Falharam"], ["expired", "Expirados"], ["refunded", "Estornados"]];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const method = { card: "Cartão", pix: "PIX", manual: "Manual" } as Record<string, string>;
  return <div className="flex flex-col gap-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">Pagamentos</h1><p className="page-sub">Cartão, PIX e lançamentos manuais. O gateway de cada um é escolhido em Chaves de API.</p></div><ManualCredit /></header>
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))" }}>
      {([["Recebido no total", sum()], ["Cartão", sum("card")], ["PIX", sum("pix")], ["Manual", sum("manual")]] as [string, number][]).map(([l, v]) => <div key={l} className="card stat"><small>{l}</small><strong>{brl(v)}</strong></div>)}
    </div>
    <div className="flex flex-wrap gap-2">{tabs.map(([k, l]) => <Link key={k} href={`?s=${k}`} className={`chip${s === k ? " chip-accent" : ""}`}>{l}</Link>)}</div>
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Data</th><th>Cliente</th><th>Pacote</th><th>Valor</th><th>Créditos</th><th>Forma</th><th>Status</th><th>Ref.</th><th></th></tr></thead>
      <tbody>{(data ?? []).map((o) => { const u = o.u as unknown as { email: string; name: string } | null; return <tr key={o.id}>
        <td>{dateTimeBR(o.created_at)}</td><td><span style={{ color: "var(--white)" }}>{u?.name || "—"}</span><br /><span className="muted" style={{ fontSize: 12 }}>{u?.email}</span></td>
        <td>{o.plan_name}</td><td style={{ color: "var(--white)" }}>{brl(o.amount_cents)}</td><td>{o.credits}</td><td>{method[o.method] ?? o.method}</td><td><StatusChip s={o.status} /></td>
        <td><code style={{ fontSize: 11 }} className="muted" title={o.provider_ref ?? ""}>{o.provider_ref ? o.provider_ref.slice(0, 14) + "…" : "—"}</code></td>
        <td><OrderActions id={o.id} status={o.status} provider={o.provider} /></td>
      </tr>; })}
      {!data?.length && <tr><td colSpan={9} className="muted" style={{ textAlign: "center", padding: 30 }}>Nenhum pedido por aqui ainda.</td></tr>}</tbody>
    </table></div>
    {pages > 1 && <div className="flex items-center justify-center gap-2">{page > 1 && <Link className="btn btn-ghost btn-sm" href={`?s=${s}&p=${page - 1}`}>Anterior</Link>}<span className="muted" style={{ fontSize: 13 }}>Página {page} de {pages}</span>{page < pages && <Link className="btn btn-ghost btn-sm" href={`?s=${s}&p=${page + 1}`}>Próxima</Link>}</div>}
  </div>;
}
