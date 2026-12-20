import { getSite } from "@/lib/data";
import { SiteForm } from "@/components/admin/SiteForm";

export const metadata = { title: "Textos do site" };
export default async function Page() {
  return <div className="flex flex-col gap-5" style={{ maxWidth: 860 }}>
    <header><h1 className="page-title">Textos do site</h1><p className="page-sub">Mude a chamada principal da landing e os contatos de suporte sem precisar de deploy.</p></header>
    <SiteForm init={await getSite()} />
  </div>;
}
