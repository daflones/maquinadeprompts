import { apiUser } from "@/lib/auth";
import { audit } from "@/lib/db";
import { handle } from "@/lib/api";
import { maskKey, openAtRest, readEnvelope, sealAtRest } from "@/lib/mq/server";
import { mqDecode, mqEncode, utf8 } from "@/lib/mq/core";

/**
 * Laboratório CMQ-1 do admin. Sempre por envelope cifrado.
 * Abrir um texto "mq1." de chave de usuário (purpose eleven) devolve só a versão mascarada.
 */
export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { body, reply } = await readEnvelope<{ op: string; text?: string; purpose?: string }>(req);
  const text = String(body.text ?? "");
  const purpose = ["default", "settings", "eleven", "ecdh", "lab"].includes(String(body.purpose)) ? String(body.purpose) : "lab";
  if (text.length > 20000) return reply({ error: "Texto grande demais." }, 400);
  try {
    switch (body.op) {
      case "encode": return reply({ out: mqEncode(utf8.encode(text)) });
      case "decode": return reply({ out: utf8.decode(mqDecode(text.trim())) });
      case "seal": {
        if (purpose !== "lab") return reply({ error: "No laboratório, cifre só com o propósito lab." }, 400);
        return reply({ out: await sealAtRest(text, "lab") });
      }
      case "open": {
        if (purpose === "ecdh") return reply({ error: "A chave privada do servidor nunca é exibida." }, 400);
        const plain = await openAtRest(text.trim(), purpose);
        await audit(a.id, "admin.crypto.open", purpose);
        return reply({ out: purpose === "lab" ? plain : maskKey(plain), masked: purpose !== "lab" });
      }
      default: return reply({ error: "Operação desconhecida." }, 400);
    }
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message.replace(/^.*operation-specific reason$/, "Falhou: chave, propósito ou texto não batem.") : "Falhou." }, 400);
  }
});
