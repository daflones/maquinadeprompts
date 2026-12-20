import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROMPT_LIST_COLS, type PromptRow } from "@/lib/data";
import { unlockedIds } from "@/lib/prompts";
import { Store } from "@/components/prompts/Store";

export const metadata = { title: "Loja do acervo" };
export default async function Page() {
  const u = await requireUser();
  const [{ data }, own] = await Promise.all([
    db().from("mp_prompts").select(PROMPT_LIST_COLS).eq("is_library", true).eq("status", "active").order("number"),
    unlockedIds(u.id),
  ]);
  return <div className="flex flex-col gap-6">
    <header><h1 className="page-title">Loja do acervo</h1><p className="page-sub">Cada crédito libera um estilo para sempre. O JSON fica na sua coleção para copiar e baixar quando quiser.</p></header>
    <Store items={(data ?? []) as PromptRow[]} owned={[...own]} credits={u.credits} />
  </div>;
}
