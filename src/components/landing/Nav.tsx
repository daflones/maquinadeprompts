"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "../ui/Logo";

const LINKS = [["#exemplos", "Exemplos"], ["#como-funciona", "Como funciona"], ["#acervo", "Acervo"], ["#precos", "Preços"], ["#faq", "Dúvidas"]];

export function Nav({ logged }: { logged: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <header className={`nav${scrolled ? " scrolled" : ""}`}>
    <div className="container-x flex items-center justify-between" style={{ height: 68 }}>
      <Logo />
      <nav className="hidden md:flex items-center gap-7" style={{ fontSize: 14, color: "var(--fg2)" }}>
        {LINKS.map(([h, l]) => <a key={h} href={h} className="hover:text-white transition-colors">{l}</a>)}
      </nav>
      <div className="hidden md:flex items-center gap-2">
        {logged ? <Link href="/app" className="btn btn-primary btn-sm">Abrir painel</Link> : <>
          <Link href="/entrar" className="btn btn-ghost btn-sm">Entrar</Link>
          <Link href="/cadastro" className="btn btn-primary btn-sm">Começar agora</Link>
        </>}
      </div>
      <div className="md:hidden"><button className="icon-btn" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button></div>
    </div>
    {open && <div className="md:hidden container-x" style={{ paddingBottom: 18 }}>
      <div className="flex flex-col gap-1">
        {LINKS.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="side-link">{l}</a>)}
        <div className="flex gap-2 mt-2">
          {logged ? <Link href="/app" className="btn btn-primary flex-1">Abrir painel</Link> : <>
            <Link href="/entrar" className="btn btn-ghost flex-1">Entrar</Link>
            <Link href="/cadastro" className="btn btn-primary flex-1">Começar</Link>
          </>}
        </div>
      </div>
    </div>}
  </header>;
}
