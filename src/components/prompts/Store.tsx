"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Search, Sparkles, Unlock } from "lucide-react";
import { PromptCard } from "./PromptCard";
import { toast } from "../ui/toast";
import type { PromptRow } from "@/lib/data";

export function Store({ items, owned, credits }: { items: PromptRow[]; owned: string[]; credits: number }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Todas");
  const [show, setShow] = useState<"all" | "owned" | "locked">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [own, setOwn] = useState(() => new Set(owned));
  const [cr, setCr] = useState(credits);
  const cats = useMemo(() => ["Todas", ...new Set(items.map((i) => i.category))], [items]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((p) => (cat === "Todas" || p.category === cat) && (show === "all" || (show === "owned" ? own.has(p.id) : !own.has(p.id)))
      && (!s || `${p.title} ${p.summary} ${p.category} ${p.tags.join(" ")}`.toLowerCase().includes(s)));
  }, [items, q, cat, show, own]);
  async function unlock(p: PromptRow) {
    if (cr <= 0) { router.push("/app/planos"); return; }
    setBusy(p.id);
    const res = await fetch("/api/prompts/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
    const d = await res.json() as { ok?: boolean; status?: string; error?: string };
    setBusy(null);
    if (!res.ok) { toast(d.error ?? "Não deu certo."); if (res.status === 402) router.push("/app/planos"); return; }
    setOwn(new Set([...own, p.id])); if (d.status === "ok") setCr(cr - 1);
    toast(`“${p.title}” liberado!`); router.refresh();
  }
  return <div className="flex flex-col gap-5">
    <div className="card card-pad flex flex-wrap items-center gap-3" style={{ padding: 14 }}>
      <div style={{ position: "relative", flex: "1 1 260px" }}><Search size={16} style={{ position: "absolute", left: 13, top: 13, color: "var(--muted)" }} /><input className="input" style={{ paddingLeft: 38 }} placeholder="Buscar estilo, cenário, efeito…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <select className="select" style={{ width: 230 }} value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
      <div className="flex gap-1" style={{ padding: 4, border: "1px solid var(--border)", borderRadius: 12 }}>
        {([["all", "Todos"], ["locked", "Bloqueados"], ["owned", "Liberados"]] as const).map(([k, l]) => <button key={k} className={`btn btn-xs ${show === k ? "btn-primary" : ""}`} style={show === k ? {} : { background: "transparent" }} onClick={() => setShow(k)}>{l}</button>)}
      </div>
      <span className="chip chip-accent"><Sparkles size={13} /> {cr} créditos</span>
    </div>
    <p className="muted" style={{ fontSize: 13, margin: 0 }}>{list.length} estilos</p>
    <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
      {list.map((p) => <PromptCard key={p.id} p={p} owned={own.has(p.id)} footer={own.has(p.id)
        ? <Link href={`/app/prompt/${p.slug}`} className="btn btn-glass btn-sm" style={{ marginTop: 6 }}>Abrir JSON</Link>
        : <button className="btn btn-primary btn-sm" style={{ marginTop: 6 }} disabled={busy === p.id} onClick={() => unlock(p)}>{busy === p.id ? <Loader2 size={14} className="spin" /> : <Unlock size={14} />}{cr > 0 ? "Liberar · 1 crédito" : "Comprar créditos"}</button>} />)}
    </div>
  </div>;
}
