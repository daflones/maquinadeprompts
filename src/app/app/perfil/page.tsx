import { requireUser } from "@/lib/auth";
import { ElevenKeyCard } from "@/components/app/ElevenKeyCard";
import { AccountForm } from "@/components/app/AccountForm";
import { dateBR } from "@/lib/format";

export const metadata = { title: "Perfil" };
export default async function Page() {
  const u = await requireUser();
  return <div className="flex flex-col gap-6" style={{ maxWidth: 820 }}>
    <header><h1 className="page-title">Perfil e chave</h1><p className="page-sub">Conta criada em {dateBR(u.created_at)} · {u.full_access ? "Acesso total ao acervo" : "Acervo ainda não liberado"}</p></header>
    <ElevenKeyCard hint={u.eleven_key_hint} />
    <AccountForm name={u.name} email={u.email} />
  </div>;
}
