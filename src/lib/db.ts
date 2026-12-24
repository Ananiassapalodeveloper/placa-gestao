import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { Pool } from "pg";
import { seed } from "./seed";
import type { DB } from "./types";

/**
 * Armazenamento:
 *  - DATABASE_URL definido (Vercel/Neon/Supabase/Postgres) → Postgres (obrigatório em produção na Vercel,
 *    onde o disco é só de leitura e cada pedido pode correr numa instância diferente).
 *  - Sem DATABASE_URL → ficheiro data/db.json (só para desenvolvimento local).
 */
const DIR = path.join(process.cwd(), "data");
const FILE = path.join(DIR, "db.json");
export const UPLOAD_DIR = path.join(DIR, "uploads");

export const usingPostgres = () => !!process.env.DATABASE_URL;
/** Na Vercel sem base de dados nada pode ser guardado: avisa em vez de falhar às escuras. */
export const storageMissing = () => !process.env.DATABASE_URL && !!process.env.VERCEL;

const g = globalThis as unknown as { __placaDb?: DB; __placaPool?: Pool; __placaInit?: Promise<void>; __placaChain?: Promise<unknown> };

function normalize(db: Partial<DB>): DB {
  const base = seed();
  return {
    admins: db.admins?.length ? db.admins : base.admins,
    clients: db.clients ?? [], owners: db.owners ?? [], properties: db.properties ?? [],
    reservations: db.reservations ?? [], payments: db.payments ?? [], searches: db.searches ?? [], audit: db.audit ?? [],
    settings: { ...base.settings, ...(db.settings ?? {}), prices: { ...base.settings.prices, ...(db.settings?.prices ?? {}) } },
  };
}

// ------------------------------------------------------------------ Postgres
function pool() {
  if (!g.__placaPool) {
    const url = process.env.DATABASE_URL!;
    g.__placaPool = new Pool({
      connectionString: url,
      max: Number(process.env.PLACA_PG_POOL_MAX ?? 3),
      idleTimeoutMillis: 10_000,
      ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
    });
  }
  return g.__placaPool;
}
function initPg() {
  g.__placaInit ??= (async () => {
    const p = pool();
    await p.query(`CREATE TABLE IF NOT EXISTS placa_doc (id int PRIMARY KEY, data jsonb NOT NULL)`);
    await p.query(`CREATE TABLE IF NOT EXISTS placa_upload (name text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL)`);
    await p.query(`INSERT INTO placa_doc (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING`, [JSON.stringify(seed())]);
  })().catch((e) => { g.__placaInit = undefined; throw e; });
  return g.__placaInit;
}

// ------------------------------------------------------------------ Ficheiro (local)
function fileLoad(): DB {
  if (g.__placaDb) return g.__placaDb;
  let loaded: DB | null = null;
  try {
    loaded = normalize(JSON.parse(fs.readFileSync(FILE, "utf8")) as Partial<DB>);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") {
      try { fs.renameSync(FILE, `${FILE}.corrompido-${Date.now()}`); } catch {}
      console.error("[placa] data/db.json inválido — cópia guardada, dados novos criados.", e);
    }
  }
  g.__placaDb = loaded ?? seed();
  if (!loaded) fileSave();
  return g.__placaDb;
}
function fileSave() {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(g.__placaDb, null, 1));
    try { fs.renameSync(tmp, FILE); } catch { fs.copyFileSync(tmp, FILE); try { fs.unlinkSync(tmp); } catch {} }
  } catch (e) {
    console.error("[placa] não foi possível gravar data/db.json (dados só em memória):", (e as Error).message);
  }
}

// ------------------------------------------------------------------ API
function assertStorage() {
  if (storageMissing()) throw new Error("DATABASE_URL não está definido. Configure uma base de dados Postgres nas variáveis de ambiente da Vercel.");
}

async function readRaw(): Promise<DB> {
  assertStorage();
  if (!usingPostgres()) return fileLoad();
  await initPg();
  const r = await pool().query("SELECT data FROM placa_doc WHERE id = 1");
  return normalize(r.rows[0].data as Partial<DB>);
}

/** Lê o estado actual. Dentro do mesmo pedido o resultado é reutilizado (React cache). */
export const getDb = cache(async (): Promise<DB> => {
  const db = await readRaw();
  if (needsSweep(db)) await mutate((d) => { sweep(d); });
  else return db;
  return readRaw();
});

/** Lê → altera → grava, de forma segura para pedidos simultâneos (transacção com bloqueio no Postgres). */
export async function mutate<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  assertStorage();
  if (!usingPostgres()) {
    const run = async () => {
      const db = fileLoad();
      const out = await fn(db);
      fileSave();
      return out;
    };
    const next = (g.__placaChain ?? Promise.resolve()).then(run, run);
    g.__placaChain = next.catch(() => undefined);
    return next;
  }
  await initPg();
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const r = await client.query("SELECT data FROM placa_doc WHERE id = 1 FOR UPDATE");
    const db = normalize(r.rows[0].data as Partial<DB>);
    const out = await fn(db);
    await client.query("UPDATE placa_doc SET data = $1::jsonb WHERE id = 1", [JSON.stringify(db)]);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function resetDemo() {
  await mutate((d) => { Object.assign(d, seed()); });
  if (!usingPostgres()) { g.__placaDb = seed(); fileSave(); }
}

export function uid(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ------------------------------------------------------------------ Imagens
export async function putImage(name: string, mime: string, data: Buffer) {
  assertStorage();
  if (usingPostgres()) {
    await initPg();
    await pool().query("INSERT INTO placa_upload (name, mime, data) VALUES ($1,$2,$3) ON CONFLICT (name) DO NOTHING", [name, mime, data]);
  } else {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), data);
  }
}
export async function getImage(name: string): Promise<{ mime: string; data: Buffer } | null> {
  if (usingPostgres()) {
    await initPg();
    const r = await pool().query("SELECT mime, data FROM placa_upload WHERE name = $1", [name]);
    return r.rows[0] ? { mime: r.rows[0].mime, data: r.rows[0].data } : null;
  }
  const ext = name.split(".")[1];
  try {
    return { mime: ext === "jpg" ? "image/jpeg" : `image/${ext}`, data: fs.readFileSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name)) };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ Regras de tempo
function needsSweep(db: DB) {
  const now = Date.now();
  return db.reservations.some((r) => r.status === "requested" && new Date(r.expiresAt).getTime() < now)
    || db.payments.some((p) => p.status === "pending" && now - new Date(p.createdAt).getTime() > 24 * 36e5);
}

/** Regra dos 60 min: solicitações não confirmadas pelo alojamento expiram e o quarto volta a ficar livre. */
function sweep(db: DB) {
  const now = Date.now();
  for (const rv of db.reservations) {
    if (rv.status === "requested" && new Date(rv.expiresAt).getTime() < now) {
      rv.status = "expired";
      rv.updatedAt = new Date().toISOString();
      const room = db.properties.find((p) => p.id === rv.propertyId)?.rooms.find((x) => x.id === rv.roomId);
      if (room) room.available = Math.min(room.total, room.available + 1);
    }
  }
  for (const pg of db.payments) {
    if (pg.status === "pending" && now - new Date(pg.createdAt).getTime() > 24 * 36e5) pg.status = "expired";
  }
}
