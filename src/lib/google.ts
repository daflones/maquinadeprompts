import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getSetting } from "./db";

export const NONCE_COOKIE = "mq_gnonce";
const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** ID do cliente OAuth (é público). Vale o salvo em mp_settings.google; se não houver, o do servidor. */
export async function googleClientId(): Promise<string | null> {
  return (await getSetting<{ client_id?: string } | null>("google", null))?.client_id || process.env.GOOGLE_CLIENT_ID || null;
}

export type GoogleProfile = { sub: string; email: string; name: string; picture: string | null; authoritative: boolean };

/** Confere assinatura, emissor, público, validade e nonce do ID token. Devolve null se algo não bater. */
export async function verifyGoogleToken(token: string, clientId: string, nonce: string): Promise<GoogleProfile | null> {
  try {
    const { payload: p } = await jwtVerify(token, jwks, {
      audience: clientId, issuer: ["https://accounts.google.com", "accounts.google.com"], algorithms: ["RS256"], requiredClaims: ["exp", "sub", "email"],
    });
    if (p.nonce !== nonce || !p.sub || typeof p.email !== "string" || p.email_verified !== true) return null;
    const email = p.email.trim().toLowerCase();
    return {
      sub: p.sub, email,
      name: (typeof p.name === "string" && p.name.trim() ? p.name.trim() : email.split("@")[0]).slice(0, 80),
      picture: typeof p.picture === "string" && /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//.test(p.picture) ? p.picture : null,
      // O Google só garante o dono atual do e-mail em contas Gmail e Workspace.
      authoritative: email.endsWith("@gmail.com") || typeof p.hd === "string",
    };
  } catch (e) {
    console.warn("[google] token recusado:", e instanceof Error ? e.message : e);
    return null;
  }
}
