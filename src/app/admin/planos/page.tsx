import { getPlans } from "@/lib/data";
import { PlansEditor } from "@/components/admin/PlansEditor";

export const metadata = { title: "Planos e preços" };
export default async function Page() {
  const plans = await getPlans(true);
  return <div className="flex flex-col gap-5" style={{ maxWidth: 980 }}>
    <header><h1 className="page-title">Planos e preços</h1><p className="page-sub">O que você salvar aqui aparece na hora na landing e na página de compra. Quem paga qualquer plano ativo recebe acesso a todos os prompts do acervo.</p></header>
    <PlansEditor plans={plans} />
  </div>;
}
