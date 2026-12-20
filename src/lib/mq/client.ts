"use client";
import { mqDecode, openReply, sealForServer } from "./core";

let pub: Promise<Uint8Array> | null = null;
function serverKey() {
  if (!pub) pub = fetch("/api/mq/key").then((r) => r.json()).then((j: { pub: string }) => mqDecode(j.pub))
    .catch((e) => { pub = null; throw e; });
  return pub;
}

/** POST cifrado com a CMQ-1. A resposta volta cifrada e é aberta aqui. */
export async function secureFetch<T = unknown>(url: string, payload: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const { text, key } = await sealForServer(await serverKey(), payload);
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-MQ": "1" }, body: JSON.stringify({ mq: text }) });
  const json = await res.json().catch(() => ({})) as { mq?: string; error?: string };
  const data = (json.mq ? await openReply(key, json.mq) : json) as T;
  return { ok: res.ok, status: res.status, data };
}
