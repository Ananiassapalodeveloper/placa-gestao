import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { bearer, type Role } from "./auth";
import { putImage } from "./db";

export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { return {} as T; }
}

/** Devolve a sessão ou null (o handler responde 401). */
export function session(req: Request, role: Role) {
  return bearer(req, role);
}

const MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
/** Aceita data URLs base64 (jpeg/png/webp, até 4 MB) e URLs já guardadas; grava os ficheiros novos. */
export async function saveImages(list: unknown): Promise<string[] | { error: string }> {
  if (!Array.isArray(list)) return { error: "Imagens inválidas." };
  if (list.length > 8) return { error: "Máximo de 8 fotografias." };
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") return { error: "Imagem inválida." };
    if (item.startsWith("/api/uploads/") || item.startsWith("data:image/svg+xml")) { out.push(item); continue; }
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(item);
    if (!m) return { error: "Formato de imagem não suportado (use JPG, PNG ou WebP)." };
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 4 * 1024 * 1024) return { error: "Cada fotografia deve ter no máximo 4 MB." };
    const name = `${crypto.randomBytes(12).toString("hex")}.${MIME[m[1]]}`;
    await putImage(name, m[1], buf);
    out.push(`/api/uploads/${name}`);
  }
  return out;
}
