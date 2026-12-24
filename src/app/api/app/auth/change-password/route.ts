import { bearer } from "@/lib/auth";
import { mutate } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { body, fail, ok } from "@/lib/api";

/** POST { current, next } — o proprietário troca a palavra-passe temporária no 1.º acesso. */
export async function POST(req: Request) {
  const s = bearer(req);
  if (!s || s.role === "admin") return fail("Não autenticado.", 401);
  const b = await body<{ current?: string; next?: string }>(req);
  if (!b.next || b.next.length < 6) return fail("A nova palavra-passe deve ter pelo menos 6 caracteres.");
  const hash = hashPassword(b.next);
  const res = await mutate((d) => {
    const user = s.role === "owner" ? d.owners.find((o) => o.id === s.sub) : d.clients.find((c) => c.id === s.sub);
    if (!user || !verifyPassword(b.current ?? "", user.passwordHash)) return false;
    user.passwordHash = hash;
    if ("mustChangePassword" in user) user.mustChangePassword = false;
    return true;
  });
  return res ? ok({ ok: true }) : fail("Palavra-passe actual incorrecta.", 403);
}
