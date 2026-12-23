import Link from "next/link";
import { AudioLines, BadgeDollarSign, KeyRound, Layers, Library, ShoppingCart, Unlock, UserPlus, Users } from "lucide-react";
import { db } from "@/lib/db";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusChip } from "@/components/admin/StatusChip";

export const metadata = { title: "Visão geral" };

async function count(table: string, f?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  let q = db().from(table).select("*", { count: "exact", head: true });
  if (f) q = f(q);
  const { count: n } = await q;
  return n ?? 0;
}

export default async function Page() {
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [users, users7, keys, library, community, unlocks, narrations, pending, paidRes, recentUsers, recentOrders] = await Promise.all([
    count("mp_users"), count("mp_users", (q) => q.gte("created_at", since7)), count("mp_users", (q) => q.not("eleven_key_hint", "is", null)),
    count("mp_prompts", (q) => q.eq("is_library", true).neq("status", "removed")),
    count("mp_prompts", (q) => q.eq("is_library", false).eq("visibility", "community").neq("status", "removed")),
    count("mp_users", (q) => q.eq("full_access", true)), count("mp_narrations"), count("mp_orders", (q) => q.eq("status", "pending")),
    db().from("mp_orders").select("user_id,amount_cents,paid_at,method").eq("status", "paid").limit(10000),
    db().from("mp_users").select("id,name,email,created_at").order("created_at", { ascending: false }).limit(6),
    db().from("mp_orders").select("id,plan_name,amount_cents,status,method,created_at,u:mp_users(email)").order("created_at", { ascending: false }).limit(6),
  ]);
  const paid = paidRes.data ?? [];
  const revenue = paid.reduce((s, o) => s + o.amount_cents, 0);
  const revenue30 = paid.filter((o) => o.paid_at && o.paid_at >= since30).reduce((s, o) => s + o.amount_cents, 0);
  const buyers = new Set(paid.filter((o) => o.amount_cents > 0).map((o) => o.user_id)).size;
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); return d.toISOString().slice(0, 10); });
  const byDay = days.map((d) => ({ d, v: paid.filter((o) => o.paid_at?.slice(0, 10) === d).reduce((s, o) => s + o.amount_cents, 0) }));
  const max = Math.max(1, ...byDay.map((x) => x.v));
  const stats: [string, string, typeof Users, string?][] = [
    ["Usuários", users.toLocaleString("pt-BR"), Users, `+${users7} nos últimos 7 dias`],
    ["Clientes pagantes", buyers.toLocaleString("pt-BR"), BadgeDollarSign, users ? `${Math.round((buyers / users) * 100)}% dos usuários` : undefined],
    ["Receita total", brl(revenue), ShoppingCart, `${brl(revenue30)} em 30 dias`],
    ["Pedidos pendentes", String(pending), ShoppingCart, "PIX aguardando ou checkout aberto"],
    ["Prompts no acervo", String(library), Library],
    ["Prompts da comunidade", String(community), Layers],
    ["Contas com acesso total", unlocks.toLocaleString("pt-BR"), Unlock],
    ["Narrações geradas", narrations.toLocaleString("pt-BR"), AudioLines, `${keys} contas com chave ElevenLabs`],
  ];
  return <div className="flex flex-col gap-6">
    <header><h1 className="page-title">Visão geral</h1><p className="page-sub">Tudo o que acontece na Máquina de Prompts, em tempo real.</p></header>
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
      {stats.map(([label, value, Icon, sub]) => <div key={label} className="card stat"><small><Icon size={14} />{label}</small><strong>{value}</strong>{sub && <small style={{ marginTop: 4 }}>{sub}</small>}</div>)}
    </div>
    <section className="card card-pad">
      <div className="flex items-center justify-between"><h2 style={{ fontSize: 16, margin: 0 }}>Receita dos últimos 14 dias</h2><span className="muted" style={{ fontSize: 13 }}>{brl(byDay.reduce((s, x) => s + x.v, 0))}</span></div>
      <div className="flex items-end gap-1.5" style={{ height: 150, marginTop: 18 }}>
        {byDay.map(({ d, v }) => <div key={d} title={`${d.split("-").reverse().slice(0, 2).join("/")}: ${brl(v)}`} className="flex flex-1 flex-col items-center gap-1.5" style={{ height: "100%", justifyContent: "flex-end" }}>
          <div style={{ width: "100%", height: `${Math.max(2, (v / max) * 100)}%`, borderRadius: 6, background: v ? "linear-gradient(180deg,var(--accent2),var(--accent))" : "rgba(255,255,255,.07)" }} />
          <small className="muted" style={{ fontSize: 10 }}>{d.slice(8)}</small>
        </div>)}
      </div>
    </section>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card card-pad">
        <div className="flex items-center justify-between" style={{ marginBottom: 10 }}><h2 style={{ fontSize: 16, margin: 0 }}><UserPlus size={15} style={{ display: "inline", marginRight: 6 }} />Cadastros recentes</h2><Link href="/admin/usuarios" className="muted" style={{ fontSize: 13 }}>Ver todos</Link></div>
        {(recentUsers.data ?? []).map((u) => <div key={u.id} className="flex items-center justify-between" style={{ padding: "9px 0", borderTop: "1px solid var(--border)", fontSize: 13 }}>
          <span><strong style={{ fontWeight: 500 }}>{u.name || "Sem nome"}</strong> <span className="muted">{u.email}</span></span><span className="muted">{dateTimeBR(u.created_at)}</span></div>)}
      </section>
      <section className="card card-pad">
        <div className="flex items-center justify-between" style={{ marginBottom: 10 }}><h2 style={{ fontSize: 16, margin: 0 }}><KeyRound size={15} style={{ display: "inline", marginRight: 6 }} />Pedidos recentes</h2><Link href="/admin/pagamentos" className="muted" style={{ fontSize: 13 }}>Ver todos</Link></div>
        {(recentOrders.data ?? []).map((o) => <div key={o.id} className="flex items-center justify-between gap-3" style={{ padding: "9px 0", borderTop: "1px solid var(--border)", fontSize: 13 }}>
          <span>{o.plan_name} · <span className="muted">{(o.u as unknown as { email: string } | null)?.email}</span></span>
          <span className="flex items-center gap-2"><strong style={{ fontWeight: 500 }}>{brl(o.amount_cents)}</strong><StatusChip s={o.status} /></span></div>)}
      </section>
    </div>
  </div>;
}

