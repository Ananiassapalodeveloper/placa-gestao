import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { verifyPassword } from "./password";

const SECRET = process.env.PLACA_SECRET ?? "placa-dev-secret-change-me";
export type Role = "admin" | "owner" | "client";
export interface Session { sub: string; role: Role; exp: number }

export function signToken(sub: string, role: Role, hours = 12) {
  const body = Buffer.from(JSON.stringify({ sub, role, exp: Date.now() + hours * 3600_000 } satisfies Session)).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}
export function readToken(token?: string | null): Session | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export const COOKIE = "placa_admin";

export async function currentAdmin() {
  const s = readToken((await cookies()).get(COOKIE)?.value);
  if (!s || s.role !== "admin") return null;
  return (await getDb()).admins.find((a) => a.id === s.sub) ?? null;
}
export async function requireAdmin() {
  const a = await currentAdmin();
  if (!a) redirect("/login");
  return a;
}

/** Autenticação genérica por email/password (admin, proprietário ou cliente). */
export async function authenticate(email: string, password: string) {
  const db = await getDb();
  const e = email.trim().toLowerCase();
  const admin = db.admins.find((x) => x.email === e);
  if (admin && verifyPassword(password, admin.passwordHash)) return { role: "admin" as const, id: admin.id, name: admin.name };
  const owner = db.owners.find((x) => x.email === e);
  if (owner && verifyPassword(password, owner.passwordHash)) {
    if (owner.status !== "active") return { error: "Conta suspensa. Contacte a PLACA." };
    return { role: "owner" as const, id: owner.id, name: owner.name, mustChangePassword: owner.mustChangePassword };
  }
  const client = db.clients.find((x) => x.email === e);
  if (client && verifyPassword(password, client.passwordHash)) {
    if (client.status !== "active") return { error: "Conta bloqueada. Contacte a PLACA." };
    return { role: "client" as const, id: client.id, name: client.name };
  }
  return { error: "Email ou palavra-passe incorrectos." };
}

/** Sessão a partir do cabeçalho Authorization: Bearer (para a app móvel). */
export function bearer(req: Request, role?: Role) {
  const h = req.headers.get("authorization") ?? "";
  const s = readToken(h.startsWith("Bearer ") ? h.slice(7) : null);
  if (!s || (role && s.role !== role)) return null;
  return s;
}
