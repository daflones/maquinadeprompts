import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateBR, initials } from "@/lib/format";
import { UserActions } from "@/components/admin/UserRow";

export const metadata = { title: "Usuários" };
const PER = 50;

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; p?: string }> }) {
  const me = await requireAdmin();
  const { q = "", f = "", p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  let query = db().from("mp_users").select("id,email,name,role,full_access,banned,eleven_key_hint,avatar_hue,created_at,last_login_at", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`email.ilike.%${term}%,name.ilike.%${term}%`);
  if (f === "admin") query = query.eq("role", "admin");
  if (f === "banned") query = query.eq("banned", true);
  if (f === "key") query = query.not("eleven_key_hint", "is", null);
  if (f === "access") query = query.eq("full_access", true);
  const { data, count } = await query;
  const ids = (data ?? []).map((u) => u.id);
  const [{ data: paid }, { data: unl }] = await Promise.all([
    ids.length ? db().from("mp_orders").select("user_id,amount_cents").eq("status", "paid").in("user_id", ids) : Promise.resolve({ data: [] as { user_id: string; amount_cents: number }[] }),
    ids.length ? db().from("mp_unlocks").select("user_id").in("user_id", ids) : Promise.resolve({ data: [] as { user_id: string }[] }),
  ]);
  const spent = new Map<string, number>(); for (const o of paid ?? []) spent.set(o.user_id, (spent.get(o.user_id) ?? 0) + o.amount_cents);
  const owned = new Map<string, number>(); for (const r of unl ?? []) owned.set(r.user_id, (owned.get(r.user_id) ?? 0) + 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const filters: [string, string][] = [["", "Todos"], ["access", "Com acesso total"], ["key", "Com chave ElevenLabs"], ["admin", "Admins"], ["banned", "Bloqueados"]];
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ q, f, ...o }).toString();
  return <div className="flex flex-col gap-5">
    <header><h1 className="page-title">Usuários</h1><p className="page-sub">{count ?? 0} contas. Libere ou tire o acesso, troque senha, bloqueie ou apague.</p></header>
    <form className="flex flex-wrap items-center gap-2">
      <div style={{ position: "relative", flex: "1 1 260px" }}><Search size={15} className="muted" style={{ position: "absolute", left: 13, top: 14 }} /><input name="q" defaultValue={q} className="input" placeholder="Buscar por e-mail ou nome" style={{ paddingLeft: 36 }} /></div>
      <input type="hidden" name="f" value={f} />
      <button className="btn btn-glass btn-sm">Buscar</button>
    </form>
    <div className="flex flex-wrap gap-2">{filters.map(([k, l]) => <Link key={k} href={qs({ f: k, p: "1" })} className={`chip${f === k ? " chip-accent" : ""}`}>{l}</Link>)}</div>
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Conta</th><th>Acesso</th><th>Coleção</th><th>Gastou</th><th>ElevenLabs</th><th>Desde</th><th>Último acesso</th><th></th></tr></thead>
      <tbody>{(data ?? []).map((u) => <tr key={u.id}>
        <td><div className="flex items-center gap-2.5"><span style={{ width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, background: `hsl(${u.avatar_hue} 70% 45%)`, color: "#fff", flexShrink: 0 }}>{initials(u.name, u.email)}</span>
          <span><strong style={{ color: "var(--white)", fontWeight: 500 }}>{u.name || "Sem nome"}</strong>{u.role === "admin" && <span className="chip chip-violet" style={{ fontSize: 10.5, marginLeft: 6, padding: "1px 7px" }}>admin</span>}{u.banned && <span className="chip chip-danger" style={{ fontSize: 10.5, marginLeft: 6, padding: "1px 7px" }}>bloqueado</span>}<br /><span className="muted" style={{ fontSize: 12 }}>{u.email}</span></span></div></td>
        <td>{u.full_access ? <span className="chip chip-ok" style={{ fontSize: 11 }}>total</span> : <span className="muted">—</span>}</td><td>{owned.get(u.id) ?? 0}</td><td>{((spent.get(u.id) ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
        <td>{u.eleven_key_hint ? <span className="chip chip-ok" style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>{u.eleven_key_hint}</span> : <span className="muted">—</span>}</td>
        <td>{dateBR(u.created_at)}</td><td>{dateBR(u.last_login_at)}</td>
        <td><UserActions u={u} self={u.id === me.id} /></td>
      </tr>)}</tbody>
    </table></div>
    {pages > 1 && <div className="flex items-center justify-center gap-2">{page > 1 && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page - 1) })}>Anterior</Link>}<span className="muted" style={{ fontSize: 13 }}>Página {page} de {pages}</span>{page < pages && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page + 1) })}>Próxima</Link>}</div>}
  </div>;
}
