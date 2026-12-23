import { requireUser } from "@/lib/auth";
import { ElevenKeyCard } from "@/components/app/ElevenKeyCard";
import { AccountForm } from "@/components/app/AccountForm";
import { Avatar } from "@/components/ui/Avatar";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";

export const metadata = { title: "Perfil" };
export default async function Page() {
  const u = await requireUser();
  const { data: login } = await db().from("mp_users").select("password_hash,google_sub").eq("id", u.id).single();
  return <div className="flex flex-col gap-6" style={{ maxWidth: 820 }}>
    <header className="flex items-center gap-4"><Avatar user={u} size={64} /><div><h1 className="page-title">Perfil e chave</h1><p className="page-sub">Conta criada em {dateBR(u.created_at)} · {u.full_access ? "Acesso total ao acervo" : "Acervo ainda não liberado"}</p></div></header>
    <ElevenKeyCard hint={u.eleven_key_hint} />
    <AccountForm name={u.name} email={u.email} hasPassword={!!login?.password_hash} google={!!login?.google_sub} />
  </div>;
}
