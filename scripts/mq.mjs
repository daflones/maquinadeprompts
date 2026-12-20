#!/usr/bin/env node
/**
 * CMQ-1 na linha de comando (Node 20+, sem dependências).
 *
 *   node scripts/mq.mjs encode "texto"            -> escreve no alfabeto MQ64
 *   node scripts/mq.mjs decode "<mq64>"           -> lê do alfabeto MQ64 (mostra texto ou hex)
 *   node scripts/mq.mjs seal  "texto" [propósito] -> cifra como o banco (precisa MQ_MASTER_KEY)
 *   node scripts/mq.mjs open  "mq1.…" [propósito] -> descriptografa um valor do banco (precisa MQ_MASTER_KEY)
 *   node scripts/mq.mjs selftest                  -> confere que tudo bate
 *
 * Propósitos usados pelo site: eleven (chaves ElevenLabs), settings (Stripe no painel), ecdh (par do servidor).
 * Exemplo: MQ_MASTER_KEY='...' node scripts/mq.mjs open "mq1.Xy..." eleven
 */
import { webcrypto as crypto } from "node:crypto";

const MQ64 = "MAQUINDEPROTSabcdefghijklmnopqrstuvwxyzBCFGHJKLVWXYZ0123456789-_";
const STEP = 7;
const INDEX = new Map([...MQ64].map((c, i) => [c, i]));
const te = new TextEncoder(), td = new TextDecoder();

export function mqEncode(bytes, rotor = crypto.getRandomValues(new Uint8Array(1))[0] & 63) {
  const sx = []; let buf = 0, bits = 0;
  for (const b of bytes) { buf = (buf << 8) | b; bits += 8; while (bits >= 6) { bits -= 6; sx.push((buf >> bits) & 63); } buf &= (1 << bits) - 1; }
  if (bits > 0) sx.push((buf << (6 - bits)) & 63);
  let sum = rotor, s = MQ64[rotor];
  sx.forEach((v, i) => { s += MQ64[(v + rotor + i * STEP) % 64]; sum += v; });
  return s + MQ64[sum % 64];
}

export function mqDecode(text) {
  const idx = [...text].map((c) => { const i = INDEX.get(c); if (i === undefined) throw new Error(`símbolo fora do alfabeto: "${c}"`); return i; });
  if (idx.length < 2) throw new Error("texto curto demais");
  const r = idx[0], check = idx.at(-1);
  let sum = r;
  const sx = idx.slice(1, -1).map((c, i) => { const v = (((c - r - i * STEP) % 64) + 64) % 64; sum += v; return v; });
  if (sum % 64 !== check) throw new Error("verificação falhou: texto alterado ou incompleto");
  const out = []; let buf = 0, bits = 0;
  for (const v of sx) { buf = (buf << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); } buf &= (1 << bits) - 1; }
  return Uint8Array.from(out);
}

async function restKey(purpose) {
  const m = process.env.MQ_MASTER_KEY;
  if (!m || m.length < 32) throw new Error("defina MQ_MASTER_KEY (a mesma do servidor)");
  const base = await crypto.subtle.importKey("raw", te.encode(m), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode("mq1-at-rest"), info: te.encode(purpose) }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function seal(plain, purpose = "default") {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(purpose) }, await restKey(purpose), te.encode(plain)));
  const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
  return "mq1." + mqEncode(all);
}

export async function open(text, purpose = "default") {
  if (!text.startsWith("mq1.")) throw new Error('o valor precisa começar com "mq1."');
  const all = mqDecode(text.slice(4));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12), additionalData: te.encode(purpose) }, await restKey(purpose), all.slice(12));
  return td.decode(pt);
}

const hex = (b) => Buffer.from(b).toString("hex");
const [, , cmd, arg = "", purpose] = process.argv;
try {
  if (cmd === "encode") console.log(mqEncode(te.encode(arg)));
  else if (cmd === "decode") { const b = mqDecode(arg.replace(/^mq1[er]?\./, "")); const s = td.decode(b); console.log(/^[\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]*$/.test(s) && !s.includes("\ufffd") ? s : `(binário, ${b.length} bytes) ${hex(b)}`); }
  else if (cmd === "seal") console.log(await seal(arg, purpose));
  else if (cmd === "open") console.log(await open(arg, purpose));
  else if (cmd === "selftest") {
    const sample = te.encode("Máquina de Prompts ✓");
    for (let r = 0; r < 64; r++) if (td.decode(mqDecode(mqEncode(sample, r))) !== "Máquina de Prompts ✓") throw new Error("rotor " + r);
    const bad = mqEncode(sample, 5); const flipped = bad.slice(0, 3) + (bad[3] === "M" ? "A" : "M") + bad.slice(4);
    let caught = false; try { mqDecode(flipped); } catch { caught = true; }
    if (!caught) throw new Error("verificação não pegou alteração");
    if (process.env.MQ_MASTER_KEY) { const s = await seal("teste", "lab"); if (await open(s, "lab") !== "teste") throw new Error("seal/open"); console.log("AES ok:", s); }
    console.log("MQ64 ok (64 rotores, verificação detecta alteração)");
  } else { console.log("uso: node scripts/mq.mjs encode|decode|seal|open|selftest \"texto\" [propósito]"); process.exit(1); }
} catch (e) { console.error("erro:", e.message); process.exit(1); }
