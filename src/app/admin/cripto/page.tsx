import { CryptoLab } from "@/components/admin/CryptoLab";

export const metadata = { title: "Criptografia CMQ-1" };
const STEPS: [string, string][] = [
  ["1. Separe o prefixo", "mq1. = guardado no banco · mq1e. = pedido do navegador · mq1r. = resposta do servidor."],
  ["2. Leia o alfabeto", "O 1º símbolo é o rotor r. O último é a verificação. Cada símbolo do meio, na posição i, vale v = (índice − r − 7·i) mod 64 no alfabeto MQ64. A soma (r + todos os v) mod 64 tem de bater com a verificação."],
  ["3. Junte os bits", "Cada v tem 6 bits. Em sequência, eles formam os bytes (8 bits) originais; sobras no fim são descartadas."],
  ["4. Separe IV e tag", "Bytes 0–11 = IV do AES-GCM. O resto = texto cifrado com a tag de 16 bytes no fim."],
  ["5. Derive a chave", "Banco: HKDF-SHA256(MQ_MASTER_KEY, salt \"mq1-at-rest\", info = propósito). Pedidos: ECDH P-256 entre a chave do navegador (65 bytes no começo) e a chave do servidor, depois HKDF (salt \"mq1-envelope\", info \"maquina-de-prompts\")."],
  ["6. Abra com AES-256-GCM", "Dado adicional (AAD): o propósito no banco, \"req\" nos pedidos, \"res\" nas respostas. Se a tag não bater, o texto foi alterado."],
];

export default function Page() {
  return <div className="flex flex-col gap-6" style={{ maxWidth: 1000 }}>
    <header><h1 className="page-title">Criptografia CMQ-1</h1><p className="page-sub">A Cifra da Máquina tem duas camadas: AES-256-GCM (padrão de mercado, faz a segurança de verdade) e o alfabeto próprio MQ64 com rotor e verificação, que é a ‘língua’ que as nossas APIs entendem. Guia completo em docs/CRIPTOGRAFIA.md no repositório, e o comando <code>node scripts/mq.mjs</code> para descriptografar fora do site.</p></header>
    <section className="card card-pad">
      <h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Como descriptografar, em 6 passos</h2>
      <div className="grid gap-3 md:grid-cols-2">{STEPS.map(([t, d]) => <div key={t} style={{ padding: "12px 14px", border: "1px solid var(--border)", borderRadius: 14 }}><strong style={{ fontSize: 13.5 }}>{t}</strong><p className="muted" style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.6 }}>{d}</p></div>)}</div>
    </section>
    <CryptoLab />
  </div>;
}
