/**
 * CMQ-1 — Cifra da Máquina, versão 1.
 *
 * Duas camadas:
 *  1. Criptografia de verdade: AES-256-GCM (chave de 256 bits, IV de 12 bytes,
 *     tag de autenticação de 16 bytes). Para pedidos do navegador, a chave AES
 *     vem de um acordo ECDH P-256 com a chave pública do servidor.
 *  2. Alfabeto próprio (MQ64): os bytes cifrados são escritos num alfabeto de
 *     64 símbolos com ordem própria e um "rotor" que gira a cada símbolo.
 *     Um símbolo final de verificação detecta qualquer letra trocada.
 *
 * Funciona igual no navegador e no Node 20+ (só usa WebCrypto).
 * Guia completo para descriptografar: docs/CRIPTOGRAFIA.md
 */

/** O alfabeto da Máquina: começa por M-A-Q-U-I-N-A-D-E-P-R-O-M-P-T-S (sem repetir). */
export const MQ64 = "MAQUINDEPROTSabcdefghijklmnopqrstuvwxyzBCFGHJKLVWXYZ0123456789-_";
/** Passo do rotor: o deslocamento muda 7 casas a cada símbolo. */
export const ROTOR_STEP = 7;

const INDEX = new Map<string, number>([...MQ64].map((c, i) => [c, i]));
if (INDEX.size !== 64) throw new Error("MQ64 precisa de 64 símbolos únicos");

/* ------------------------------------------------------------------ */
/* Camada 2: alfabeto próprio                                          */
/* ------------------------------------------------------------------ */

/** Bytes -> sextetos (base 64 binária, sem padding). */
function toSextets(bytes: Uint8Array): number[] {
  const out: number[] = [];
  let buf = 0, bits = 0;
  for (const b of bytes) {
    buf = (buf << 8) | b; bits += 8;
    while (bits >= 6) { bits -= 6; out.push((buf >> bits) & 63); }
    buf &= (1 << bits) - 1;
  }
  if (bits > 0) out.push((buf << (6 - bits)) & 63);
  return out;
}

function fromSextets(values: number[]): Uint8Array {
  const out: number[] = [];
  let buf = 0, bits = 0;
  for (const v of values) {
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); }
    buf &= (1 << bits) - 1;
  }
  return Uint8Array.from(out);
}

/**
 * Escreve bytes no alfabeto MQ64 com rotor.
 * Formato: [rotor][símbolos...][verificação]
 *  - rotor r: símbolo aleatório (0..63) que define o deslocamento inicial
 *  - símbolo i: MQ64[(sexteto_i + r + i*7) mod 64]
 *  - verificação: MQ64[(r + soma dos sextetos) mod 64]
 */
export function mqEncode(bytes: Uint8Array, rotor?: number): string {
  const r = rotor ?? (crypto.getRandomValues(new Uint8Array(1))[0] & 63);
  const sx = toSextets(bytes);
  let sum = r;
  let s = MQ64[r];
  sx.forEach((v, i) => { s += MQ64[(v + r + i * ROTOR_STEP) % 64]; sum += v; });
  return s + MQ64[sum % 64];
}

export function mqDecode(text: string): Uint8Array {
  if (text.length < 2) throw new Error("MQ64: texto curto demais");
  const idx = [...text].map((c) => {
    const i = INDEX.get(c);
    if (i === undefined) throw new Error(`MQ64: símbolo fora do alfabeto: "${c}"`);
    return i;
  });
  const r = idx[0];
  const check = idx[idx.length - 1];
  const body = idx.slice(1, -1);
  let sum = r;
  const sx = body.map((c, i) => {
    const v = (((c - r - i * ROTOR_STEP) % 64) + 64) % 64;
    sum += v;
    return v;
  });
  if (sum % 64 !== check) throw new Error("MQ64: verificação falhou (texto alterado ou incompleto)");
  return fromSextets(sx);
}

/* ------------------------------------------------------------------ */
/* Camada 1: AES-256-GCM                                               */
/* ------------------------------------------------------------------ */

const te = new TextEncoder();
const td = new TextDecoder();

/** Normaliza para ArrayBuffer (evita conflitos de tipos do TS com SharedArrayBuffer). */
function ab(u: Uint8Array): ArrayBuffer {
  return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;
}

export async function hkdfKey(secret: Uint8Array, salt: string, info: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", ab(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: ab(te.encode(salt)), info: ab(te.encode(info)) },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

export async function aesSeal(key: CryptoKey, plain: Uint8Array, aad?: string): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: ab(iv), ...(aad ? { additionalData: ab(te.encode(aad)) } : {}) }, key, ab(plain)));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv); out.set(ct, 12);
  return out;
}

export async function aesOpen(key: CryptoKey, sealed: Uint8Array, aad?: string): Promise<Uint8Array> {
  const iv = sealed.slice(0, 12);
  const ct = sealed.slice(12);
  return new Uint8Array(await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ab(iv), ...(aad ? { additionalData: ab(te.encode(aad)) } : {}) }, key, ab(ct)));
}

/* ------------------------------------------------------------------ */
/* Envelope de pedido (navegador -> servidor) via ECDH P-256           */
/* ------------------------------------------------------------------ */

export const ENVELOPE_PREFIX = "mq1e.";
export const REPLY_PREFIX = "mq1r.";
export const REST_PREFIX = "mq1.";

export async function importServerPublic(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", ab(raw), { name: "ECDH", namedCurve: "P-256" }, false, []);
}

async function sessionKey(priv: CryptoKey, pub: CryptoKey): Promise<CryptoKey> {
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, priv, 256));
  return hkdfKey(bits, "mq1-envelope", "maquina-de-prompts");
}

/** Navegador: cifra um objeto para o servidor. Devolve o texto e a chave para ler a resposta. */
export async function sealForServer(serverPublicRaw: Uint8Array, payload: unknown) {
  const serverPub = await importServerPublic(serverPublicRaw);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ephRaw = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const key = await sessionKey(eph.privateKey, serverPub);
  const sealed = await aesSeal(key, te.encode(JSON.stringify(payload)), "req");
  const bytes = new Uint8Array(ephRaw.length + sealed.length);
  bytes.set(ephRaw); bytes.set(sealed, ephRaw.length);
  return { text: ENVELOPE_PREFIX + mqEncode(bytes), key };
}

/** Servidor: abre o envelope com a chave privada e devolve o objeto e a chave da sessão. */
export async function openFromClient(serverPrivate: CryptoKey, text: string) {
  if (!text.startsWith(ENVELOPE_PREFIX)) throw new Error("envelope inválido");
  const bytes = mqDecode(text.slice(ENVELOPE_PREFIX.length));
  const ephRaw = bytes.slice(0, 65);
  const sealed = bytes.slice(65);
  const ephPub = await importServerPublic(ephRaw);
  const key = await sessionKey(serverPrivate, ephPub);
  const plain = await aesOpen(key, sealed, "req");
  return { payload: JSON.parse(td.decode(plain)) as unknown, key };
}

export async function sealReply(key: CryptoKey, payload: unknown): Promise<string> {
  return REPLY_PREFIX + mqEncode(await aesSeal(key, te.encode(JSON.stringify(payload)), "res"));
}

export async function openReply(key: CryptoKey, text: string): Promise<unknown> {
  if (!text.startsWith(REPLY_PREFIX)) throw new Error("resposta inválida");
  return JSON.parse(td.decode(await aesOpen(key, mqDecode(text.slice(REPLY_PREFIX.length)), "res")));
}

export const utf8 = { encode: (s: string) => te.encode(s), decode: (b: Uint8Array) => td.decode(b) };
