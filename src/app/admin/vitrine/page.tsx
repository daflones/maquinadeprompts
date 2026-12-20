import { getShowcase } from "@/lib/data";
import { ShowcaseEditor } from "@/components/admin/ShowcaseEditor";

export const metadata = { title: "Vitrine da landing" };
export default async function Page() {
  const items = await getShowcase(true);
  return <div className="flex flex-col gap-5" style={{ maxWidth: 1000 }}>
    <header><h1 className="page-title">Vitrine da landing</h1><p className="page-sub">Os exemplos da seção “Vídeos feitos com a Máquina”. Use as animações em código que já vêm prontas ou cole o link de um .mp4 renderizado (recomendado: 6 a 15 exemplos). {items.length === 0 && "Enquanto a lista estiver vazia, a landing mostra as 9 animações padrão."}</p></header>
    <ShowcaseEditor items={items} />
  </div>;
}
