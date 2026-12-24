import { authenticate, signToken } from "@/lib/auth";
import { body, fail, ok } from "@/lib/api";

/** POST { email, password } → { token, role, name, mustChangePassword } (cliente ou proprietário). */
export async function POST(req: Request) {
  const b = await body<{ email?: string; password?: string }>(req);
  const res = await authenticate(b.email ?? "", b.password ?? "");
  if ("error" in res) return fail(res.error ?? "Erro", 401);
  if (res.role === "admin") return fail("Use o painel web.", 403);
  return ok({ token: signToken(res.id, res.role, 24 * 30), role: res.role, name: res.name, mustChangePassword: "mustChangePassword" in res ? res.mustChangePassword : false });
}
