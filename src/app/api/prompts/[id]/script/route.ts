import { currentUser } from "@/lib/auth";
import { canRead, getPromptBySlugOrId } from "@/lib/prompts";

type Spec = {
  formato?: { duracao_alvo_s?: number };
  cenas?: { n?: number; inicio_s?: number; fim_s?: number; funcao?: string; fala?: string }[];
  narracao?: { voz?: { persona?: string; genero?: string; idade?: string; tom?: string; sotaque?: string }; ritmo?: string; direcao?: string; voice_settings?: Record<string, unknown>;
    falas?: ({ id?: string; cena?: number; texto?: string; pausa_depois_s?: number; emocao?: string } | string)[] };
};

/** Roteiro de narração em .txt para quem vai gravar a própria voz (narração personalizada). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return new Response("Entre na sua conta.", { status: 401 });
  const p = await getPromptBySlugOrId((await params).id);
  if (!p || !(await canRead(u, p))) return new Response("Sem acesso.", { status: 403 });
  let spec: Spec = {}; try { spec = JSON.parse(p.body); } catch { /* texto livre */ }
  const n = spec.narracao ?? {};
  const cenas = new Map((spec.cenas ?? []).map((c, i) => [c.n ?? i + 1, c]));
  const L: string[] = [];
  L.push(`ROTEIRO DE NARRAÇÃO — ${p.title}`, `Máquina de Prompts · ${p.is_library ? `acervo MQ-${String(p.number ?? 0).padStart(3, "0")}` : "comunidade"}`, "=".repeat(60), "");
  if (n.voz) {
    L.push("PERSONAGEM / VOZ");
    if (n.voz.persona) L.push(`  Quem fala: ${n.voz.persona}`);
    if (n.voz.genero || n.voz.idade) L.push(`  Perfil: ${[n.voz.genero, n.voz.idade].filter(Boolean).join(", ")}`);
    if (n.voz.tom) L.push(`  Tom: ${n.voz.tom}`);
    if (n.voz.sotaque) L.push(`  Sotaque: ${n.voz.sotaque}`);
    L.push("");
  }
  if (n.ritmo || n.direcao) { L.push("DIREÇÃO"); if (n.ritmo) L.push(`  Ritmo: ${n.ritmo}`); if (n.direcao) L.push(`  ${n.direcao}`); L.push(""); }
  if (spec.formato?.duracao_alvo_s) L.push(`Duração alvo do vídeo: ${spec.formato.duracao_alvo_s}s`, "");
  L.push("FALAS (grave na ordem, uma tomada por fala)", "-".repeat(60));
  const falas = (n.falas ?? []).map((f, i) => typeof f === "string" ? { id: `f${i + 1}`, texto: f } : f);
  if (!falas.length) L.push("  Este prompt não traz falas prontas. Escreva as suas e atualize o prompt na página de narração.");
  falas.forEach((f, i) => {
    const c = f.cena !== undefined ? cenas.get(f.cena) : undefined;
    const tempo = c && c.inicio_s !== undefined ? ` · cena ${f.cena} (${c.inicio_s}s–${c.fim_s}s${c.funcao ? `, ${c.funcao}` : ""})` : "";
    const tags = (f.texto ?? "").match(/\[[a-z ]+\]/g)?.join(" ");
    L.push("", `${String(i + 1).padStart(2, "0")}. [${f.id ?? `f${i + 1}`}]${tempo}`);
    L.push(`    “${(f.texto ?? "").replace(/\[[a-z ]+\]\s*/g, "").trim()}”`);
    if (tags || f.emocao) L.push(`    Emoção: ${[tags, f.emocao].filter(Boolean).join(" ")}`);
    if (f.pausa_depois_s) L.push(`    Pausa depois: ${f.pausa_depois_s}s`);
  });
  L.push("", "-".repeat(60), "COMO GRAVAR",
    "  1. Ambiente silencioso, celular a um palmo da boca, sem eco.",
    "  2. Leia cada fala inteira; reticências = pausa; CAIXA ALTA = ênfase.",
    "  3. Exporte um único arquivo narracao.mp3 (ou .wav) com as falas na ordem.",
    "  4. Mande para o Claude o JSON do vídeo + narracao.mp3 e peça:",
    "     \"Use este áudio como relógio do vídeo: transcreva com tempo por palavra,",
    "      posicione cada cena no início da fala correspondente e mixe com trilha e efeitos.\"",
    "", "Dica: quer usar uma voz de IA? Abra Narração ElevenLabs no painel e escolha este prompt.");
  return new Response(L.join("\n"), { headers: {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Disposition": `attachment; filename="roteiro-${p.slug}.txt"`,
    "Cache-Control": "private, no-store",
  } });
}
