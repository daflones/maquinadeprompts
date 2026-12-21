"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

/** Busca que atualiza ?q= (com pequena espera) e volta para a página 1. */
export function SearchBox({ placeholder = "Buscar…" }: { placeholder?: string }) {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") === q) return;
      const n = new URLSearchParams(sp.toString()); if (q) n.set("q", q); else n.delete("q"); n.delete("page");
      router.replace(`${path}${n.toString() ? `?${n}` : ""}`, { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="search-in"><Search size={16} /><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    {q && <button className="icon-btn" style={{ position: "absolute", right: 6, top: "50%", translate: "0 -50%", width: 28, height: 28, border: 0 }} onClick={() => setQ("")} aria-label="Limpar"><X size={14} /></button>}</div>;
}
