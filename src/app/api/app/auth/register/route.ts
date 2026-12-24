import { signToken } from "@/lib/auth";
import { registerClient } from "@/lib/domain";
import { body, fail, ok } from "@/lib/api";

/** POST { name, phone, email, password, acceptedTerms } — só clientes se registam sozinhos. */
export async function POST(req: Request) {
  const b = await body<{ name?: string; phone?: string; email?: string; password?: string; acceptedTerms?: boolean }>(req);
  const res = await registerClient({ name: b.name ?? "", phone: b.phone ?? "", email: b.email ?? "", password: b.password ?? "", acceptedTerms: b.acceptedTerms === true });
  if ("client" in res) return ok({ token: signToken(res.client.id, "client", 24 * 30), role: "client", name: res.client.name }, 201);
  return fail(res.error ?? "Erro");
}
