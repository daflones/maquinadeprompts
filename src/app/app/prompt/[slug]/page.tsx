import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AudioLines, Braces, Camera, Clapperboard, Clock, Music2, Palette, Unlock, User } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canRead, getPromptBySlugOrId, hasLibrary, hasUnlock } from "@/lib/prompts";
import { previewOf } from "@/lib/previews";
import { Cover } from "@/components/ui/Cover";
import { Comments, GrabButton, JsonPanel, OwnerActions, Rating } from "@/components/prompts/PromptClient";
import { OwnerVideo } from "@/components/prompts/VideoField";
import { NarrationPanel } from "@/components/prompts/NarrationPanel";

type Spec = { cenas?: { funcao: string; inicio_s: number; fim_s: number; visual: string }[]; direcao_de_arte?: { paleta?: { hex: string; papel: string }[]; tipografia?: { destaque: string; texto: string } }; camera?: { movimento_base: string }; trilha?: { estilo: string; bpm: number }; narracao?: { voz?: { persona: string; tom: string } } };

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ nova?: string }> }) {
  const { nova } = await searchParams;
  const u = await requireUser();
  const p = await getPromptBySlugOrId((await params).slug);
  if (!p || (p.status !== "active" && u.role !== "admin" && p.author_id !== u.id)) notFound();
  if (!p.is_library && p.visibility === "private" && p.author_id !== u.id && u.role !== "admin") notFound();
  const all = hasLibrary(u);
  const access = await canRead(u, p);
  const owned = await hasUnlock(u.id, p.id);
  let spec: Spec | null = null; try { spec = JSON.parse(p.body); } catch { /* texto livre */ }
  const community = !p.is_library;
  const media = previewOf(p);
  const [{ data: myRate }, { data: comments }] = await Promise.all([
    db().from("mp_ratings").select("stars").eq("user_id", u.id).eq("prompt_id", p.id).maybeSingle(),
    db().from("mp_comments").select("id,body,created_at,user_id,user:mp_users(name,avatar_hue)").eq("prompt_id", p.id).eq("hidden", false).order("created_at"),
  ]);
  return <div className="flex flex-col gap-6" style={{ maxWidth: 1180 }}>
    <Link href={community ? "/app/comunidade" : "/app/loja"} className="muted flex items-center gap-1.5" style={{ fontSize: 14 }}><ArrowLeft size={15} /> {community ? "Comunidade" : "Acervo"}</Link>
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="flex flex-col gap-4">
        {media.video ? <div className="vphone" style={{ maxWidth: 320 }}><div className="scr"><video src={media.video} poster={media.poster ?? undefined} controls playsInline loop preload="metadata" style={{ width: "100%", height: "100%", objectFit: community ? "contain" : "cover" }} /></div></div>
          : <Cover palette={p.palette} title={p.title} number={p.is_library ? p.number : null} demo={p.demo} category={p.category} />}
        {media.sample && <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>Prévia de 8 segundos do estilo, sem narração.{p.duration_s ? ` O JSON dirige o vídeo completo, de ${p.duration_s} segundos, com a sua marca.` : ""}</p>}
        {community && (p.author_id === u.id || u.role === "admin") && <OwnerVideo id={p.id} has={!!p.video_url} />}
        <div className="card card-pad flex flex-col gap-3" style={{ fontSize: 14 }}>
          <div className="flex flex-wrap gap-2"><span className="chip">{p.category}</span>{p.duration_s && <span className="chip"><Clock size={12} /> {p.duration_s}s</span>}<span className="chip">9:16 · 1080x1920</span></div>
          {community && <span className="flex items-center gap-2 muted"><User size={14} /> por {p.author?.name ?? "alguém da comunidade"}</span>}
          {spec?.direcao_de_arte?.paleta && <div className="flex gap-2">{spec.direcao_de_arte.paleta.map((c) => <span key={c.hex} title={`${c.hex} · ${c.papel}`} style={{ width: 30, height: 30, borderRadius: 9, background: c.hex, border: "1px solid var(--border2)" }} />)}</div>}
        </div>
      </div>
      <div className="flex flex-col gap-5 min-w-0">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="page-title">{p.title}</h1><p className="page-sub" style={{ maxWidth: 680 }}>{p.summary}</p></div>
          {(p.author_id === u.id || u.role === "admin") && community && <OwnerActions id={p.id} slug={p.slug} />}
        </header>
        {community && all && <div className="card card-pad flex flex-wrap items-center justify-between gap-3"><Rating id={p.id} avg={Number(p.rating_avg)} count={p.rating_count} mine={myRate?.stars ?? 0} />{p.author_id !== u.id && (p.available ? <GrabButton id={p.id} has={owned} /> : <span className="chip">Indisponível para pegar</span>)}</div>}
        {spec && <div className="grid gap-3 sm:grid-cols-2">
          {spec.cenas && <div className="card card-pad"><small className="muted flex items-center gap-2"><Clapperboard size={14} /> Cenas</small><ol style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 13, color: "var(--fg2)", lineHeight: 1.8 }}>{spec.cenas.map((c, i) => <li key={i}><strong style={{ color: "var(--white)" }}>{c.funcao}</strong> <span className="mono muted">{c.inicio_s}–{c.fim_s}s</span></li>)}</ol></div>}
          <div className="card card-pad flex flex-col gap-3" style={{ fontSize: 13, color: "var(--fg2)" }}>
            {spec.camera && <span className="flex gap-2"><Camera size={14} style={{ flexShrink: 0, marginTop: 3, color: "var(--accent2)" }} />{spec.camera.movimento_base}</span>}
            {spec.direcao_de_arte?.tipografia && <span className="flex gap-2"><Palette size={14} style={{ flexShrink: 0, marginTop: 3, color: "var(--accent2)" }} />{spec.direcao_de_arte.tipografia.destaque} + {spec.direcao_de_arte.tipografia.texto}</span>}
            {spec.trilha && <span className="flex gap-2"><Music2 size={14} style={{ flexShrink: 0, marginTop: 3, color: "var(--accent2)" }} />{spec.trilha.estilo} · {spec.trilha.bpm} BPM</span>}
            {spec.narracao?.voz && <span className="flex gap-2"><AudioLines size={14} style={{ flexShrink: 0, marginTop: 3, color: "var(--accent2)" }} />{spec.narracao.voz.persona}: {spec.narracao.voz.tom}</span>}
          </div>
        </div>}
        <section className="card card-pad">
          <h2 className="flex items-center gap-2" style={{ fontSize: 17, margin: "0 0 14px" }}><Braces size={17} style={{ color: "var(--accent2)" }} /> {spec ? "JSON do vídeo" : "Prompt"}</h2>
          {access ? <JsonPanel id={p.id} slug={p.slug} body={p.body} />
            : p.is_library || !all ? <div className="flex flex-col items-start gap-3"><p className="muted" style={{ margin: 0, fontSize: 14 }}>{community ? "A comunidade faz parte do acesso total. Libere" : "Libere o acervo"} para ver, copiar e baixar o JSON completo ({Math.round(p.body.length / 1024)} KB de direção: cenas, falas, efeitos, trilha, mixagem e render).</p><Link href="/app/planos" className="btn btn-primary"><Unlock size={16} /> Liberar acesso total</Link></div>
            : <p className="muted" style={{ margin: 0 }}>O autor deixou este prompt indisponível.</p>}
        </section>
        <NarrationPanel id={p.id} slug={p.slug} mode={p.narration_mode} hasAudio={!!p.narration_audio} falas={(p.narration as { falas?: unknown[] } | null)?.falas?.length ?? 0} owner={p.author_id === u.id || (u.role === "admin" && !!p.is_library)} access={access} fresh={!!nova && p.author_id === u.id} />
        {access && <section className="alert alert-info" style={{ fontSize: 14 }}><strong>Como usar:</strong> copie o JSON e cole no Claude. Se gerou a narração aqui, envie também o <span className="mono">narracao.mp3</span> e o <span className="mono">narracao_timings.json</span>: o Claude usa o seu áudio como relógio do vídeo e faz a mixagem.</section>}
        {community && all && <section className="card card-pad"><h2 style={{ fontSize: 17, margin: "0 0 16px" }}>Comentários</h2><Comments id={p.id} initial={(comments ?? []) as never} me={u.id} admin={u.role === "admin"} /></section>}
      </div>
    </div>
  </div>;
}
