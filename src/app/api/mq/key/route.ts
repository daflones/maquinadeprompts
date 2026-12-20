import { serverPair } from "@/lib/mq/server";
import { mqEncode } from "@/lib/mq/core";

export async function GET() {
  const { pubRaw } = await serverPair();
  return Response.json({ alg: "CMQ-1 (ECDH P-256 + HKDF-SHA256 + AES-256-GCM + MQ64)", pub: mqEncode(pubRaw, 0) }, { headers: { "Cache-Control": "public, max-age=300" } });
}
