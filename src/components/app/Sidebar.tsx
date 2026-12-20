"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AudioLines, BarChart3, Coins, CreditCard, Home, KeyRound, Layers, LayoutGrid, LogOut, Menu, PlusCircle, Settings, Shield, ShoppingBag, Sparkles, Store, User, Users, X, Image as ImageIcon, LockKeyhole, Library, MessagesSquare } from "lucide-react";
import { Logo } from "../ui/Logo";
import { initials } from "@/lib/format";

type Item = [string, string, typeof Home];
const USER: [string, Item[]][] = [
  ["", [["/app", "Início", Home], ["/app/loja", "Loja do acervo", Store], ["/app/meus-prompts", "Meus prompts", Layers], ["/app/comunidade", "Comunidade", Users], ["/app/criar", "Criar prompt", PlusCircle], ["/app/narracao", "Narração ElevenLabs", AudioLines]]],
  ["Conta", [["/app/planos", "Comprar créditos", ShoppingBag], ["/app/perfil", "Perfil e chave", User]]],
];
const ADMIN: [string, Item[]][] = [
  ["Admin", [["/admin", "Visão geral", BarChart3], ["/admin/usuarios", "Usuários", Users], ["/admin/pagamentos", "Pagamentos", CreditCard], ["/admin/planos", "Planos e preços", Coins], ["/admin/acervo", "Acervo (biblioteca)", Library], ["/admin/comunidade", "Comunidade", MessagesSquare], ["/admin/vitrine", "Vitrine da landing", ImageIcon], ["/admin/chaves", "Chaves de API", KeyRound], ["/admin/cripto", "Criptografia CMQ-1", LockKeyhole], ["/admin/site", "Textos do site", Settings]]],
];

export function Sidebar({ user, admin }: { user: { name: string; email: string; credits: number; avatar_hue: number; role: string }; admin?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const groups = admin ? [...ADMIN, ["App", [["/app", "Voltar ao app", LayoutGrid]]] as [string, Item[]]] : [...USER, ...(user.role === "admin" ? [["Admin", [["/admin", "Painel admin", Shield]]] as [string, Item[]]] : [])];
  const active = (href: string) => href === "/app" || href === "/admin" ? path === href : path.startsWith(href);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/"); router.refresh(); }
  return <>
    <div className="mobile-bar"><Logo href={admin ? "/admin" : "/app"} /><button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu size={18} /></button></div>
    {open && <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 70, background: "rgba(0,0,0,.5)" }} />}
    <aside className={`side${open ? " open" : ""}`}>
      <div className="flex items-center justify-between" style={{ padding: "4px 6px 14px" }}>
        <Logo href={admin ? "/admin" : "/app"} />
        <button className="icon-btn lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu" style={{ display: open ? "grid" : "none" }}><X size={16} /></button>
      </div>
      {!admin && <Link href="/app/planos" onClick={() => setOpen(false)} className="card" style={{ padding: "14px 14px", margin: "0 2px 8px", display: "flex", alignItems: "center", gap: 12, borderRadius: 14 }}>
        <span className="plan-icon" style={{ ["--plan-accent" as string]: "var(--accent)", width: 38, height: 38 }}><Sparkles size={17} /></span>
        <span style={{ flex: 1 }}><small className="muted" style={{ fontSize: 11.5 }}>Seus créditos</small><strong style={{ display: "block", fontSize: 20, letterSpacing: "-.03em" }}>{user.credits}</strong></span>
        <span className="chip chip-accent" style={{ fontSize: 11 }}>+ comprar</span>
      </Link>}
      {groups.map(([title, items]) => <div key={title || "main"} className="flex flex-col gap-0.5">
        {title && <div className="side-sec">{title}</div>}
        {items.map(([href, label, Icon]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={`side-link${active(href) ? " active" : ""}`}><Icon size={17} />{label}</Link>)}
      </div>)}
      <div style={{ marginTop: "auto", paddingTop: 14, borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, padding: "14px 6px 4px" }}>
        <span style={{ width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700, background: `hsl(${user.avatar_hue} 70% 45%)` }}>{initials(user.name, user.email)}</span>
        <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name || "Você"}</strong><small className="muted" style={{ display: "block", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</small></span>
        <button className="icon-btn" onClick={logout} aria-label="Sair" title="Sair"><LogOut size={15} /></button>
      </div>
    </aside>
  </>;
}
