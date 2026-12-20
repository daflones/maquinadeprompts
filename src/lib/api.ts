import "server-only";
import { EnvelopeError } from "./mq/server";

export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/** Envolve um handler: erros conhecidos viram JSON legível. */
export function handle<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    try { return await fn(...a); }
    catch (e) {
      if (e instanceof EnvelopeError) return fail(e.message, 400);
      console.error("[api]", e);
      return fail("Algo deu errado. Tente de novo.", 500);
    }
  };
}

export function clientIp(req: Request) {
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
