import { getPlans } from "@/lib/data";
import { PlansEditor } from "@/components/admin/PlansEditor";

export const metadata = { title: "Planos e preços" };
export default async function Page() {
  const plans = await getPlans(true);
  return <div className="flex flex-col gap-5" style={{ maxWidth: 980 }}>
    <header><h1 className="page-title">Planos e preços</h1><p className="page-sub">O que você salvar aqui aparece na hora nos cards da landing e na página de compra. Cada prompt comprado vira 1 crédito, que libera 1 estilo do acervo.</p></header>
    <PlansEditor plans={plans} />
  </div>;
}
