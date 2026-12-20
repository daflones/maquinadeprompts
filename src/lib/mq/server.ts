import "server-only";
import { aesOpen, aesSeal, hkdfKey, mqDecode, mqEncode, openFromClient, REST_PREFIX, sealReply, utf8 } from "./core";
import { getSetting, setSetting } from "../db";

function master(): Uint8Array {
  const m = process.env.MQ_MASTER_KEY;
  if (!m || m.length < 32) throw new Error("MQ_MASTER_KEY ausente ou curta (mínimo 32 caracteres)");
  return utf8.encode(m);
}

const keys = new Map<string, Promise<CryptoKey>>();
function restKey(purpose: string) {
  let k = keys.get(purpose);
  if (!k) { k = hkdfKey(master(), "mq1-at-rest", purpose); keys.set(purpose, k); }
  return k;
}

/** Cifra um texto para guardar no banco: "mq1." + MQ64(iv || ciphertext || tag). */
export async function sealAtRest(plain: string, purpose = "default"): Promise<string> {
  return REST_PREFIX + mqEncode(await aesSeal(await restKey(purpose), utf8.encode(plain), purpose));
}

export async function openAtRest(text: string, purpose = "default"): Promise<string> {
  if (!text.startsWith(REST_PREFIX)) throw new Error("não é um texto CMQ-1 (mq1.)");
  return utf8.decode(await aesOpen(await restKey(purpose), mqDecode(text.slice(REST_PREFIX.length)), purpose));
}

/* Par de chaves ECDH do servidor: gerado uma vez, guardado cifrado em mp_settings. */
let pair: Promise<{ priv: CryptoKey; pubRaw: Uint8Array }> | null = null;

async function loadPair() {
  const saved = await getSetting<{ jwk: string; pub: string } | null>("mq_ecdh", null);
  if (saved) {
    const jwk = JSON.parse(await openAtRest(saved.jwk, "ecdh"));
    const priv = await crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    return { priv, pubRaw: mqDecode(saved.pub) };
  }
  const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  await setSetting("mq_ecdh", { jwk: await sealAtRest(JSON.stringify(jwk), "ecdh"), pub: mqEncode(pubRaw, 0) });
  return { priv: kp.privateKey, pubRaw };
}

export function serverPair() {
  if (!pair) pair = loadPair().catch((e) => { pair = null; throw e; });
  return pair;
}

/** Lê um pedido cifrado { mq: "mq1e...." } ou JSON puro (quando o envelope não é exigido). */
export async function readEnvelope<T>(req: Request, required = true): Promise<{ body: T; reply: (data: unknown, status?: number) => Promise<Response> }> {
  const raw = await req.json().catch(() => null) as { mq?: string } | null;
  if (raw && typeof raw.mq === "string") {
    const { priv } = await serverPair();
    const { payload, key } = await openFromClient(priv, raw.mq);
    return {
      body: payload as T,
      reply: async (data, status = 200) => Response.json({ mq: await sealReply(key, data) }, { status }),
    };
  }
  if (required) throw new EnvelopeError();
  return { body: (raw ?? {}) as T, reply: async (data, status = 200) => Response.json(data, { status }) };
}

export class EnvelopeError extends Error { constructor() { super("Pedido precisa vir cifrado (CMQ-1)"); } }

export function maskKey(k: string) {
  return k.length <= 8 ? "••••" : `${k.slice(0, 4)}••••${k.slice(-4)}`;
}
