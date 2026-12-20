import { apiUser } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";
import { ShowcaseInput } from "@/lib/schemas";

export const POST = handle(async (req: Request) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const p = ShowcaseInput.safeParse(await req.json());
  if (!p.success) return fail("Confira título e links (precisam começar com https://).");
  if (!p.data.demo && !p.data.video_url) return fail("Escolha uma animação ou informe o link do vídeo.");
  const { data, error } = await db().from("mp_showcase").insert(p.data).select("id").single();
  if (error) throw error;
  await audit(a.id, "admin.showcase.create", data.id);
  return Response.json({ ok: true });
});
