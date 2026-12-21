"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AudioLines, BarChart3, ChevronsLeft, ChevronsRight, Coins, CreditCard, Home, Image as ImageIcon, KeyRound, Layers, LayoutGrid, Library, LockKeyhole,
  LogOut, Menu, MessagesSquare, Plus, PlusCircle, Search, Settings, Shield, ShoppingBag, Sparkles, Store, User, Users, Compass, CornerDownLeft,
} from "lucide-react";
import { LogoMark } from "../ui/Logo";
import { initials } from "@/lib/format";

type Item = { href: string; label: string; icon: typeof Home; hint?: string };
type Group = { title: string; items: Item[] };
const USER: Group[] = [
  { title: "Criar", items: [
    { href: "/app", label: "Início", icon: Home, hint: "painel" },
    { href: "/app/loja", label: "Loja do acervo", icon: Store, hint: "200 estilos" },
    { href: "/app/comunidade", label: "Comunidade", icon: Users, hint: "prompts de outros criadores" },
    { href: "/app/criar", label: "Criar prompt", icon: PlusCircle, hint: "publicar um JSON" },
    { href: "/app/narracao", label: "Narração ElevenLabs", icon: AudioLines, hint: "gerar .mp3 com tempos" },
  ] },
  { title: "Biblioteca", items: [{ href: "/app/meus-prompts", label: "Meus prompts", icon: Layers, hint: "acervo, comunidade e criados" }] },
  { title: "Conta", items: [
    { href: "/app/planos", label: "Comprar créditos", icon: ShoppingBag },
    { href: "/app/perfil", label: "Perfil e chave", icon: User, hint: "chave ElevenLabs" },
  ] },
];
const ADMIN: Group[] = [
  { title: "Admin", items: [
    { href: "/admin", label: "Visão geral", icon: BarChart3 }, { href: "/admin/usuarios", label: "Usuários", icon: Users },
    { href: "/admin/pagamentos", label: "Pagamentos", icon: CreditCard }, { href: "/admin/planos", label: "Planos e preços", icon: Coins },
    { href: "/admin/acervo", label: "Acervo", icon: Library }, { href: "/admin/comunidade", label: "Comunidade", icon: MessagesSquare },
    { href: "/admin/vitrine", label: "Vitrine da landing", icon: ImageIcon }, { href: "/admin/chaves", label: "Chaves de API", icon: KeyRound },
    { href: "/admin/cripto", label: "Criptografia CMQ-1", icon: LockKeyhole }, { href: "/admin/site", label: "Textos do site", icon: Settings },
  ] },
  { title: "App", items: [{ href: "/app", label: "Voltar ao app", icon: LayoutGrid }] },
];

type U = { name: string; email: string; credits: number; avatar_hue: number; role: string; eleven_key_hint?: string | null };

export function AppShell({ user, admin, children }: { user: U; admin?: boolean; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [cmd, setCmd] = useState(false);
  useEffect(() => { setCollapsed(localStorage.getItem("mq_side") === "1"); }, []);
  useEffect(() => { setSheet(false); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmd((v) => !v); } if (e.key === "Escape") setCmd(false); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const groups = admin ? ADMIN : [...USER, ...(user.role === "admin" ? [{ title: "Admin", items: [{ href: "/admin", label: "Painel admin", icon: Shield }] }] : [])];
  const all = groups.flatMap((g) => g.items);
  const active = (href: string) => (href === "/app" || href === "/admin" ? path === href : path.startsWith(href));
  const current = all.filter((i) => active(i.href)).sort((a, b) => b.href.length - a.href.length)[0];
  function toggle() { const v = !collapsed; setCollapsed(v); localStorage.setItem("mq_side", v ? "1" : "0"); }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/"); router.refresh(); }
  const avatar = (s = 34) => <span style={{ width: s, height: s, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: s * .36, fontWeight: 700, background: `linear-gradient(135deg, hsl(${user.avatar_hue} 75% 55%), hsl(${(user.avatar_hue + 40) % 360} 70% 40%))`, boxShadow: "0 0 0 2px rgba(255,255,255,.08)" }}>{initials(user.name, user.email)}</span>;
  const pct = Math.min(100, (user.credits / Math.max(20, user.credits)) * 100);

  return <div className="shell2" data-collapsed={collapsed}>
    {/* ---------- Desktop: barra lateral ---------- */}
    <aside className="side2">
      <div className="brand">
        <Link href={admin ? "/admin" : "/app"} className="flex items-center gap-2.5"><LogoMark size={32} /><span className="brand-name">Máquina<span className="muted" style={{ fontWeight: 400 }}> de Prompts</span></span></Link>
        <button className="icon-btn" onClick={toggle} aria-label={collapsed ? "Expandir menu" : "Recolher menu"} title={collapsed ? "Expandir" : "Recolher"} style={{ width: 30, height: 30 }}>{collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}</button>
      </div>
      {!admin && <Link href="/app/planos" className="credit">
        <div className="flex items-center justify-between"><small className="muted" style={{ fontSize: 11.5 }}>Créditos</small><span className="chip chip-accent" style={{ fontSize: 10.5, padding: "2px 8px" }}><Plus size={10} /> comprar</span></div>
        <strong className="count">{user.credits}</strong>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <small className="muted" style={{ fontSize: 11, display: "block", marginTop: 7 }}>1 crédito libera 1 estilo do acervo</small>
      </Link>}
      {groups.map((g) => <nav key={g.title} className="flex flex-col gap-0.5" aria-label={g.title}>
        <div className="sec">{g.title}</div>
        {g.items.map((it) => <Link key={it.href} href={it.href} className={`lnk${active(it.href) ? " on" : ""}`}>
          <span className="ico"><it.icon size={17} /></span><span className="lbl">{it.label}</span>
          {it.href === "/app/narracao" && !user.eleven_key_hint && !admin && <span className="badge">chave</span>}
          <span className="tip">{it.label}</span>
        </Link>)}
      </nav>)}
      <div className="me">
        {avatar()}
        <span className="me-info" style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name || "Você"}</strong><small className="muted" style={{ display: "block", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</small></span>
        <button className="icon-btn me-info" onClick={logout} aria-label="Sair" title="Sair" style={{ width: 32, height: 32 }}><LogOut size={14} /></button>
      </div>
    </aside>

    <div style={{ minWidth: 0 }}>
      {/* ---------- Desktop: barra do topo ---------- */}
      <header className="top2">
        <div className="crumb"><span>{admin ? "Admin" : "Painel"}</span><span>/</span><b>{current?.label ?? "Prompt"}</b></div>
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <button className="search" onClick={() => setCmd(true)}><Search size={15} /><span style={{ flex: 1, textAlign: "left" }}>Buscar estilos, páginas, ações…</span><kbd>Ctrl K</kbd></button>
        </div>
        {!admin && <Link href="/app/criar" className="btn btn-glass btn-sm"><Plus size={14} /> Novo prompt</Link>}
        {!admin && <Link href="/app/planos" className="chip chip-accent" style={{ height: 34, padding: "0 12px" }}><Sparkles size={13} /> {user.credits} créditos</Link>}
        <Link href={admin ? "/admin" : "/app/perfil"} aria-label="Perfil">{avatar(34)}</Link>
      </header>

      {/* ---------- Celular: topo ---------- */}
      <header className="mtop">
        <Link href={admin ? "/admin" : "/app"} className="flex items-center gap-2"><LogoMark size={30} /><strong style={{ fontSize: 15, letterSpacing: "-.02em" }}>{current?.label ?? "Máquina"}</strong></Link>
        <div className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => setCmd(true)} aria-label="Buscar"><Search size={17} /></button>
          {!admin && <Link href="/app/planos" className="chip chip-accent" style={{ height: 34 }}><Sparkles size={13} /> {user.credits}</Link>}
        </div>
      </header>

      <main className="main2">{children}</main>
    </div>

    {/* ---------- Celular: barra de baixo ---------- */}
    {!admin ? <nav className="bnav" aria-label="Navegação">
      <Link href="/app" className={path === "/app" ? "on" : ""}><Home size={20} />Início</Link>
      <Link href="/app/loja" className={active("/app/loja") ? "on" : ""}><Store size={20} />Loja</Link>
      <Link href="/app/criar" aria-label="Criar prompt"><span className="fab"><Plus size={24} /></span></Link>
      <Link href="/app/meus-prompts" className={active("/app/meus-prompts") ? "on" : ""}><Layers size={20} />Meus</Link>
      <button onClick={() => setSheet(true)} className={sheet ? "on" : ""}><Menu size={20} />Mais</button>
    </nav> : <nav className="bnav" aria-label="Navegação" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
      <Link href="/admin" className={path === "/admin" ? "on" : ""}><BarChart3 size={20} />Geral</Link>
      <Link href="/admin/usuarios" className={active("/admin/usuarios") ? "on" : ""}><Users size={20} />Usuários</Link>
      <Link href="/admin/pagamentos" className={active("/admin/pagamentos") ? "on" : ""}><CreditCard size={20} />Pagam.</Link>
      <button onClick={() => setSheet(true)}><Menu size={20} />Mais</button>
    </nav>}
    {sheet && <><div className="sheet-bg" onClick={() => setSheet(false)} /><div className="sheet" role="dialog" aria-label="Menu">
      <div className="grab" />
      <div className="flex items-center gap-3" style={{ padding: "4px 10px 14px" }}>{avatar(44)}<div style={{ minWidth: 0, flex: 1 }}><strong style={{ display: "block" }}>{user.name}</strong><small className="muted">{user.email}</small></div>{!admin && <span className="chip chip-accent"><Sparkles size={12} /> {user.credits}</span>}</div>
      {groups.map((g) => <div key={g.title}><div className="side-sec" style={{ padding: "10px 10px 4px" }}>{g.title}</div>
        {g.items.map((it) => <Link key={it.href} href={it.href} className={`lnk${active(it.href) ? " on" : ""}`}><it.icon size={19} />{it.label}</Link>)}</div>)}
      <button className="lnk" onClick={logout} style={{ width: "100%", background: "none", border: 0, color: "#ffb3bf" }}><LogOut size={19} /> Sair</button>
    </div></>}
    {cmd && <Command items={all} onClose={() => setCmd(false)} />}
  </div>;
}

function Command({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState(""); const [i, setI] = useState(0);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const base: { label: string; hint?: string; href: string; icon: typeof Home }[] = items.filter((it) => !s || `${it.label} ${it.hint ?? ""}`.toLowerCase().includes(s)).map((it) => ({ label: it.label, hint: it.hint, href: it.href, icon: it.icon }));
    if (s) base.push({ label: `Buscar “${q.trim()}” na loja`, href: `/app/loja?q=${encodeURIComponent(q.trim())}`, icon: Store }, { label: `Buscar “${q.trim()}” na comunidade`, href: `/app/comunidade?q=${encodeURIComponent(q.trim())}`, icon: Users });
    else base.push({ label: "Rever o tour de boas-vindas", href: "/boas-vindas?rever=1", icon: Compass });
    return base;
  }, [q, items]);
  function go(href: string) { onClose(); router.push(href); }
  return <div className="cmdk" onClick={onClose}>
    <div className="cmdk-box" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Buscar">
      <div style={{ position: "relative" }}><Search size={18} style={{ position: "absolute", left: 18, top: 20, color: "var(--muted)" }} />
        <input autoFocus value={q} placeholder="Para onde vamos? Digite um estilo, página ou ação…" onChange={(e) => { setQ(e.target.value); setI(0); }}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(list.length - 1, i + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === "Enter" && list[i]) go(list[i].href); }} /></div>
      <div className="cmdk-list">{list.map((it, k) => <div key={it.href + k} className={`cmdk-item${k === i ? " on" : ""}`} onMouseEnter={() => setI(k)} onClick={() => go(it.href)}><it.icon size={16} />{it.label}{k === i ? <small><CornerDownLeft size={13} /></small> : it.hint ? <small>{it.hint}</small> : null}</div>)}</div>
    </div>
  </div>;
}
