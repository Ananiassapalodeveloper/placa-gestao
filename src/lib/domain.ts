import crypto from "node:crypto";
import { mutate, getDb, uid } from "./db";
import { hashPassword } from "./password";
import type { CategoryKey, DB, Owner, PaymentMethod, Property, ReservationStatus, Room } from "./types";
import { CATEGORIES } from "./types";

export { POLICY_CHECKLIST, REJECTION_PRESETS } from "./policy";

function log(db: DB, actor: string, action: string, target: string) {
  db.audit.unshift({ id: uid("au"), at: new Date().toISOString(), actor, action, target });
  db.audit.length = Math.min(db.audit.length, 200);
}

function tempPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.randomBytes(8), (b) => alphabet[b % alphabet.length]).join("");
}
const emailTaken = (db: DB, email: string) => [...db.admins, ...db.owners, ...db.clients].some((u) => u.email === email);

// ---------------------------------------------------------------- Proprietários
export async function createOwner(input: { name: string; email: string; phone: string }, actor: string) {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !email.includes("@")) return { error: "Indique o nome e um email válido." };
  const password = tempPassword();
  const passwordHash = hashPassword(password);
  return mutate((d) => {
    if (emailTaken(d, email)) return { error: "Já existe uma conta com este email." };
    const owner: Owner = {
      id: uid("o"), name: input.name.trim(), email, phone: input.phone.trim(), passwordHash,
      status: "active", mustChangePassword: true, createdAt: new Date().toISOString(), createdBy: actor,
    };
    d.owners.unshift(owner);
    log(d, actor, "Criou conta de proprietário", owner.name);
    return { owner, password };
  });
}

export async function resetOwnerPassword(id: string, actor: string) {
  const password = tempPassword();
  const passwordHash = hashPassword(password);
  return mutate((d) => {
    const o = d.owners.find((x) => x.id === id);
    if (!o) return { error: "Proprietário não encontrado." };
    o.passwordHash = passwordHash;
    o.mustChangePassword = true;
    log(d, actor, "Repôs palavra-passe do proprietário", o.name);
    return { owner: o, password };
  });
}

export async function setOwnerStatus(id: string, status: "active" | "suspended", actor: string) {
  await mutate((d) => {
    const o = d.owners.find((x) => x.id === id);
    if (!o) return;
    o.status = status;
    log(d, actor, status === "active" ? "Reactivou proprietário" : "Suspendeu proprietário", o.name);
    if (status === "suspended") d.properties.filter((p) => p.ownerId === id && p.status === "public").forEach((p) => (p.status = "paused"));
  });
}

export async function setClientStatus(id: string, status: "active" | "blocked", actor: string) {
  await mutate((d) => {
    const c = d.clients.find((x) => x.id === id);
    if (!c) return;
    c.status = status;
    log(d, actor, status === "active" ? "Desbloqueou utilizador" : "Bloqueou utilizador", c.name);
  });
}

export async function registerClient(input: { name: string; phone: string; email: string; password: string; acceptedTerms: boolean }) {
  const email = input.email.trim().toLowerCase();
  if (!input.acceptedTerms) return { error: "É preciso aceitar os termos e condições." };
  if (!input.name.trim() || !email.includes("@") || input.password.length < 6) return { error: "Preencha nome, email válido e palavra-passe (mín. 6)." };
  const passwordHash = hashPassword(input.password);
  return mutate((d) => {
    if (emailTaken(d, email)) return { error: "Já existe uma conta com este email." };
    const client = {
      id: uid("c"), name: input.name.trim(), phone: input.phone.trim(), email, passwordHash,
      status: "active" as const, acceptedTermsVersion: d.settings.termsVersion, createdAt: new Date().toISOString(),
    };
    d.clients.unshift(client);
    return { client };
  });
}

// ---------------------------------------------------------------- Alojamentos
export interface PropertyInput {
  name: string; category: CategoryKey; zone: string; address: string; lat: number; lng: number; phone: string;
  images: string[]; rooms: { name: string; price: number; total: number }[];
}
export async function createProperty(ownerId: string, input: PropertyInput) {
  if (!input.name?.trim() || !(input.category in CATEGORIES) || !input.zone) return { error: "Dados do alojamento incompletos." };
  if (!input.rooms?.length) return { error: "Adicione pelo menos um tipo de quarto." };
  if (!input.images?.length) return { error: "Adicione pelo menos uma fotografia." };
  const now = new Date().toISOString();
  const property: Property = {
    id: uid("p"), ownerId, name: input.name.trim(), category: input.category, zone: input.zone, address: input.address ?? "",
    lat: input.lat, lng: input.lng, phone: input.phone ?? "", images: input.images,
    rooms: input.rooms.map((r): Room => ({ id: uid("r"), name: r.name, price: r.price, total: r.total, available: r.total })),
    status: "pending_review", submittedAt: now, createdAt: now,
  };
  return mutate((d) => {
    if (!d.owners.some((o) => o.id === ownerId && o.status === "active")) return { error: "Conta indisponível." };
    d.properties.unshift(property);
    log(d, d.owners.find((o) => o.id === ownerId)?.name ?? "Proprietário", "Submeteu alojamento para revisão", property.name);
    return { property };
  });
}

export async function reviewProperty(id: string, decision: "approve" | "reject", opts: { reason?: string; checklistOk?: boolean }, actor: { id: string; name: string }) {
  return mutate((d) => {
    const p = d.properties.find((x) => x.id === id);
    if (!p) return { error: "Alojamento não encontrado." };
    if (decision === "approve") {
      if (!opts.checklistOk) return { error: "Confirme os 3 pontos da política de imagens antes de publicar." };
      p.status = "public";
      p.rejectionReason = undefined;
    } else {
      if (!opts.reason?.trim()) return { error: "Indique o motivo da rejeição para o proprietário corrigir." };
      p.status = "rejected";
      p.rejectionReason = opts.reason.trim();
    }
    p.reviewedAt = new Date().toISOString();
    p.reviewedBy = actor.id;
    log(d, actor.name, decision === "approve" ? "Publicou alojamento" : "Rejeitou alojamento", p.name);
    return { ok: true };
  });
}

export async function setPropertyStatus(id: string, status: "pending_review" | "paused" | "public", actor: string) {
  return mutate((d) => {
    const p = d.properties.find((x) => x.id === id);
    if (!p) return { error: "Alojamento não encontrado." };
    if (status === "public" && p.status !== "paused") return { error: "Só alojamentos pausados podem ser reactivados directamente." };
    p.status = status;
    log(d, actor, status === "pending_review" ? "Devolveu alojamento a revisão" : status === "paused" ? "Pausou alojamento" : "Reactivou alojamento", p.name);
    return { ok: true };
  });
}

export async function resubmitProperty(ownerId: string, id: string, images: string[]) {
  return mutate((d) => {
    const p = d.properties.find((x) => x.id === id && x.ownerId === ownerId);
    if (!p) return { error: "Alojamento não encontrado." };
    if (images.length) p.images = images;
    p.status = "pending_review";
    p.submittedAt = new Date().toISOString();
    log(d, d.owners.find((o) => o.id === ownerId)?.name ?? "Proprietário", "Voltou a submeter alojamento", p.name);
    return { ok: true };
  });
}

/** Proprietário: ajustar quartos livres e/ou pausar/mostrar um alojamento já aprovado. */
export async function ownerUpdateProperty(ownerId: string, id: string, patch: { rooms?: { id: string; available: number }[]; paused?: boolean }) {
  return mutate((d) => {
    const p = d.properties.find((x) => x.id === id && x.ownerId === ownerId);
    if (!p) return { error: "Alojamento não encontrado." };
    for (const r of patch.rooms ?? []) {
      const room = p.rooms.find((x) => x.id === r.id);
      if (room) room.available = Math.max(0, Math.min(room.total, Math.round(Number(r.available))));
    }
    if (typeof patch.paused === "boolean") {
      if (patch.paused && p.status === "public") p.status = "paused";
      else if (!patch.paused && p.status === "paused") p.status = "public";
    }
    return { property: p };
  });
}

export async function setRoomAvailability(propertyId: string, roomId: string, available: number) {
  return mutate((d) => {
    const r = d.properties.find((x) => x.id === propertyId)?.rooms.find((x) => x.id === roomId);
    if (!r) return { error: "Quarto não encontrado." };
    r.available = Math.max(0, Math.min(r.total, Math.round(available)));
    return { ok: true };
  });
}

// ---------------------------------------------------------------- Pesquisa pública (sem dados privados)
export async function publicSearch(category?: string, zone?: string) {
  return (await getDb()).properties
    .filter((p) => p.status === "public" && (!category || p.category === category) && (!zone || p.zone === zone))
    .map((p) => ({
      id: p.id, category: p.category, zone: p.zone, images: p.images,
      rooms: p.rooms.map((r) => ({ id: r.id, name: r.name, price: r.price, available: r.available })),
    }));
}

/** Registo da pesquisa + resultados grátis, num único passo. */
export async function runSearch(clientId: string, category: CategoryKey, zone: string) {
  return mutate((d) => {
    const results = d.properties
      .filter((p) => p.status === "public" && p.category === category && p.zone === zone)
      .map((p) => ({ id: p.id, category: p.category, zone: p.zone, images: p.images, rooms: p.rooms.map((r) => ({ id: r.id, name: r.name, price: r.price, available: r.available })) }));
    const search = { id: uid("s"), clientId, category, zone, results: results.length, createdAt: new Date().toISOString() };
    d.searches.unshift(search);
    return { searchId: search.id, price: d.settings.prices[category], results };
  });
}

/** Dados privados: só com pagamento CONFIRMADO do cliente para a categoria. */
export async function unlockedDetails(clientId: string, propertyId: string) {
  const d = await getDb();
  const p = d.properties.find((x) => x.id === propertyId && x.status === "public");
  if (!p) return { status: 404 as const, error: "Alojamento não encontrado." };
  const paid = d.payments.some((x) => x.clientId === clientId && x.status === "confirmed" && x.category === p.category);
  if (!paid) return { status: 402 as const, error: "Pagamento por confirmar." };
  return { status: 200 as const, data: { name: p.name, phone: p.phone, address: p.address, lat: p.lat, lng: p.lng } };
}

// ---------------------------------------------------------------- Pagamentos
export async function createPayment(clientId: string, searchId: string, method: PaymentMethod) {
  return mutate((d) => {
    const s = d.searches.find((x) => x.id === searchId && x.clientId === clientId);
    if (!s) return { error: "Pesquisa não encontrada." };
    const existing = d.payments.find((x) => x.searchId === searchId && x.status !== "expired");
    if (existing) return { payment: existing };
    const payment = {
      id: uid("pg"), clientId, searchId, category: s.category, amount: d.settings.prices[s.category], method, status: "pending" as const,
      reference: String(100000000 + crypto.randomInt(899999999)), createdAt: new Date().toISOString(),
    };
    d.payments.unshift(payment);
    return { payment };
  });
}

export async function confirmPayment(idOrRef: { id?: string; reference?: string }, actor: string) {
  return mutate((d) => {
    const p = d.payments.find((x) => (idOrRef.id ? x.id === idOrRef.id : x.reference === idOrRef.reference));
    if (!p) return { error: "Pagamento não encontrado.", notFound: true };
    if (p.status === "confirmed") return { payment: p };
    if (p.status === "expired") return { error: "Pagamento expirado. O cliente deve gerar nova referência." };
    p.status = "confirmed";
    p.confirmedAt = new Date().toISOString();
    log(d, actor, "Confirmou pagamento", `${p.reference} · ${p.amount} Kz`);
    return { payment: p };
  });
}

// ---------------------------------------------------------------- Reservas
export async function createReservation(clientId: string, propertyId: string, roomId: string) {
  return mutate((d) => {
    const client = d.clients.find((c) => c.id === clientId);
    const prop = d.properties.find((p) => p.id === propertyId);
    const room = prop?.rooms.find((r) => r.id === roomId);
    if (!client || client.status !== "active") return { error: "Conta indisponível." };
    if (!prop || prop.status !== "public" || !room) return { error: "Alojamento indisponível." };
    const paid = d.payments.some((p) => p.clientId === clientId && p.status === "confirmed" && p.category === prop.category);
    if (!paid) return { error: "Desbloqueie primeiro o alojamento (pagamento confirmado)." };
    if (room.available < 1) return { error: "Sem quartos disponíveis." };
    if (d.reservations.some((r) => r.clientId === clientId && r.propertyId === propertyId && (r.status === "requested" || r.status === "checked_in")))
      return { error: "Já tem uma reserva activa neste alojamento." };
    room.available -= 1;
    const now = Date.now();
    const reservation = {
      id: uid("rv"), clientId, propertyId, roomId, status: "requested" as const, createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + d.settings.reservationMinutes * 60_000).toISOString(), updatedAt: new Date(now).toISOString(),
    };
    d.reservations.unshift(reservation);
    return { reservation };
  });
}

const FLOW: Record<ReservationStatus, ReservationStatus[]> = {
  requested: ["checked_in", "rejected", "cancelled"],
  checked_in: ["completed"],
  completed: [], cancelled: [], rejected: [], expired: [],
};
export async function setReservationStatus(id: string, to: ReservationStatus, by: { ownerId?: string; clientId?: string; admin?: string }) {
  return mutate((d) => {
    const rv = d.reservations.find((x) => x.id === id);
    if (!rv) return { error: "Reserva não encontrada." };
    const prop = d.properties.find((p) => p.id === rv.propertyId);
    if (by.ownerId && prop?.ownerId !== by.ownerId) return { error: "Sem permissão." };
    if (by.clientId && (rv.clientId !== by.clientId || to !== "cancelled")) return { error: "Sem permissão." };
    if (!FLOW[rv.status].includes(to)) return { error: `Não é possível passar de "${rv.status}" para "${to}".` };
    if (rv.status === "requested" && new Date(rv.expiresAt).getTime() < Date.now()) return { error: "A reserva já expirou." };
    rv.status = to;
    rv.updatedAt = new Date().toISOString();
    if (["completed", "cancelled", "rejected"].includes(to)) {
      const room = prop?.rooms.find((r) => r.id === rv.roomId);
      if (room) room.available = Math.min(room.total, room.available + 1);
    }
    if (by.admin) log(d, by.admin, `Alterou reserva para "${to}"`, prop?.name ?? rv.id);
    return { reservation: rv };
  });
}

export async function updateSettings(s: { prices: Record<CategoryKey, number>; reservationMinutes: number }, actor: string) {
  await mutate((d) => {
    d.settings.prices = s.prices;
    d.settings.reservationMinutes = s.reservationMinutes;
    log(d, actor, "Alterou definições", "preços / tempo de reserva");
  });
}

// ---------------------------------------------------------------- Estatísticas
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Africa/Luanda" });
export async function dashboardStats(days = 30) {
  const db = await getDb();
  const now = Date.now();
  const since = now - days * 864e5;
  const series: Record<string, { day: string; receita: number; reservas: number; pesquisas: number }> = {};
  for (let i = days - 1; i >= 0; i--) {
    const k = dayKey(new Date(now - i * 864e5).toISOString());
    series[k] = { day: k.slice(5).split("-").reverse().join("/"), receita: 0, reservas: 0, pesquisas: 0 };
  }
  const confirmed = db.payments.filter((p) => p.status === "confirmed");
  confirmed.forEach((p) => { const s = series[dayKey(p.confirmedAt ?? p.createdAt)]; if (s) s.receita += p.amount; });
  db.reservations.forEach((r) => { const s = series[dayKey(r.createdAt)]; if (s) s.reservas++; });
  db.searches.forEach((x) => { const s = series[dayKey(x.createdAt)]; if (s) s.pesquisas++; });

  const byCategory = (Object.keys(CATEGORIES) as CategoryKey[]).map((k) => ({
    key: k, name: CATEGORIES[k],
    receita: confirmed.filter((p) => p.category === k).reduce((a, p) => a + p.amount, 0),
    pesquisas: db.searches.filter((s) => s.category === k).length,
  }));
  const zoneCount: Record<string, number> = {};
  db.searches.forEach((s) => (zoneCount[s.zone] = (zoneCount[s.zone] ?? 0) + 1));
  const byZone = Object.entries(zoneCount).map(([zone, pesquisas]) => ({ zone, pesquisas })).sort((a, b) => b.pesquisas - a.pesquisas);
  const resCount: Record<string, number> = {};
  db.reservations.forEach((r) => (resCount[r.status] = (resCount[r.status] ?? 0) + 1));

  const inWindow = (iso: string) => new Date(iso).getTime() >= since;
  const totalRes = db.reservations.filter((r) => inWindow(r.createdAt));
  return {
    revenue: confirmed.filter((p) => inWindow(p.confirmedAt ?? p.createdAt)).reduce((a, p) => a + p.amount, 0),
    paymentsConfirmed: confirmed.length,
    paymentsPending: db.payments.filter((p) => p.status === "pending").length,
    searches: db.searches.filter((s) => inWindow(s.createdAt)).length,
    conversion: db.searches.length ? Math.round((db.payments.filter((p) => p.status === "confirmed").length / db.searches.length) * 100) : 0,
    reservations: totalRes.length,
    activeReservations: db.reservations.filter((r) => r.status === "requested" || r.status === "checked_in").length,
    expiredRate: totalRes.length ? Math.round((totalRes.filter((r) => r.status === "expired").length / totalRes.length) * 100) : 0,
    clients: db.clients.length, owners: db.owners.length,
    propertiesPublic: db.properties.filter((p) => p.status === "public").length,
    propertiesPending: db.properties.filter((p) => p.status === "pending_review").length,
    series: Object.values(series), byCategory, byZone, byReservationStatus: resCount,
  };
}
