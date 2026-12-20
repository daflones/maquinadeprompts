import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { handle } from "@/lib/api";

/** Revoga a chave ElevenLabs guardada de um usuário. */
export const DELETE = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  await db().from("mp_users").update({ eleven_key_enc: null, eleven_key_hint: null }).eq("id", id);
  await audit(a.id, "admin.eleven.revoke", id);
  return Response.json({ ok: true });
});
