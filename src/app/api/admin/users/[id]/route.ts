import { z } from "zod";
import { apiUser, hashPassword } from "@/lib/auth";
import { db, audit } from "@/lib/db";
import { fail, handle } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ban"), value: z.boolean() }),
  z.object({ action: z.literal("credits"), delta: z.number().int().min(-100000).max(100000) }),
  z.object({ action: z.literal("role"), role: z.enum(["user", "admin"]) }),
  z.object({ action: z.literal("password"), password: z.string().min(8).max(200) }),
  z.object({ action: z.literal("name"), name: z.string().trim().max(80) }),
  z.object({ action: z.literal("unlock_all") }),
]);

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  const p = Body.safeParse(await req.json());
  if (!p.success) return fail("Dados inválidos.");
  const b = p.data;
  const { data: u } = await db().from("mp_users").select("id,credits,role").eq("id", id).maybeSingle();
  if (!u) return fail("Usuário não encontrado.", 404);
  if (id === a.id && (b.action === "ban" || (b.action === "role" && b.role === "user"))) return fail("Você não pode fazer isso com a sua própria conta.");
  switch (b.action) {
    case "ban": await db().from("mp_users").update({ banned: b.value }).eq("id", id); break;
    case "credits": await db().from("mp_users").update({ credits: Math.max(0, u.credits + b.delta) }).eq("id", id); break;
    case "role": await db().from("mp_users").update({ role: b.role }).eq("id", id); break;
    case "password": await db().from("mp_users").update({ password_hash: await hashPassword(b.password) }).eq("id", id); break;
    case "name": await db().from("mp_users").update({ name: b.name }).eq("id", id); break;
    case "unlock_all": {
      const { data: lib } = await db().from("mp_prompts").select("id").eq("is_library", true).neq("status", "removed");
      const rows = (lib ?? []).map((r) => ({ user_id: id, prompt_id: r.id, source: "admin" }));
      if (rows.length) await db().from("mp_unlocks").upsert(rows, { onConflict: "user_id,prompt_id", ignoreDuplicates: true });
      break;
    }
  }
  await audit(a.id, `admin.user.${b.action}`, id, b.action === "password" ? null : b);
  return Response.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const a = await apiUser(true); if (a instanceof Response) return a;
  const { id } = await params;
  if (id === a.id) return fail("Você não pode apagar a sua própria conta aqui.");
  await db().from("mp_users").delete().eq("id", id);
  await audit(a.id, "admin.user.delete", id);
  return Response.json({ ok: true });
});
