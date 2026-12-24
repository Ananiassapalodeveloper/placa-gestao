import { hashPassword } from "./password";
import type { CategoryKey, DB, Payment, Property, Reservation, Search } from "./types";
import { CATEGORIES, ZONES } from "./types";

/** Imagem de exemplo em SVG. `leak` simula uma foto que viola a política (mostra nome/morada). */
function placeholder(label: string, hue: number, leak?: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},45%,38%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},50%,22%)"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/><rect x="70" y="120" width="500" height="220" rx="14" fill="rgba(255,255,255,.12)"/><rect x="110" y="170" width="170" height="110" rx="8" fill="rgba(255,255,255,.22)"/><rect x="310" y="170" width="200" height="30" rx="6" fill="rgba(255,255,255,.22)"/><rect x="310" y="215" width="140" height="22" rx="6" fill="rgba(255,255,255,.16)"/><text x="40" y="70" font-family="sans-serif" font-size="30" fill="white" font-weight="700">${label}</text>${leak ? `<rect x="0" y="352" width="640" height="68" fill="rgba(0,0,0,.65)"/><text x="24" y="392" font-family="sans-serif" font-size="26" fill="#ffd34d" font-weight="700">${leak}</text>` : ""}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seed(): DB {
  const r = rng(2026);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const ago = (days: number, hours = 0) => new Date(now - days * 864e5 - hours * 36e5).toISOString();
  const pw = hashPassword("123456");

  const owners = [
    ["Joaquim Mateus", "dono@placa.ao"], ["Beatriz Kiala", "beatriz@placa.ao"], ["Domingos Paulo", "domingos@placa.ao"],
  ].map(([name, email], i) => ({
    id: `o${i + 1}`, name, email, phone: `92${i}${100000 + i * 3721}`.slice(0, 9), passwordHash: pw,
    status: "active" as const, mustChangePassword: false, createdAt: ago(60 - i * 8), createdBy: "a1",
  }));

  const names: [string, CategoryKey][] = [
    ["Hospedaria Girassol", "hospedaria"], ["Hotel Atlântico Sul", "hotel"], ["Residencial Mirante", "residencial"],
    ["Casa de Passagem Bem-Vindo", "casa_passagem"], ["Esplanada do Povo", "esplanada"], ["Hotel Palmeiras", "hotel"],
    ["Hospedaria Nova Vida", "hospedaria"], ["Residencial Kinaxixi", "residencial"], ["Casa de Passagem Sol", "casa_passagem"],
    ["Esplanada Kalunga", "esplanada"], ["Hotel Baía Azul", "hotel"], ["Hospedaria Tranquila", "hospedaria"],
  ];
  const properties: Property[] = names.map(([name, category], i) => {
    const total = 4 + Math.floor(r() * 12);
    const status = i < 8 ? "public" : i === 8 ? "paused" : "pending_review";
    const hue = (i * 47) % 360;
    const leak = i === 10 ? "Hotel Baía Azul · Rua da Missão 12, Talatona" : undefined;
    return {
      id: `p${i + 1}`, ownerId: owners[i % 3].id, name, category, zone: ZONES[i % ZONES.length],
      address: `Rua ${100 + i * 7}, ${ZONES[i % ZONES.length]}`,
      lat: -8.83 + r() * 0.12 - 0.06, lng: 13.23 + r() * 0.12 - 0.06, phone: `9${20 + i} ${100 + i * 11} ${200 + i * 13}`,
      images: [placeholder("Quarto", hue), placeholder("Casa de banho", hue + 20, leak), placeholder("Entrada", hue + 40)],
      rooms: [
        { id: `r${i + 1}a`, name: "Quarto simples", price: category === "hotel" ? 25000 : 8000, total, available: Math.max(1, total - 2) },
        { id: `r${i + 1}b`, name: "Quarto duplo", price: category === "hotel" ? 38000 : 12000, total: 3, available: 2 },
      ],
      status, ...(status === "public" ? { reviewedAt: ago(30 - i), reviewedBy: "a1" } : {}),
      submittedAt: status === "pending_review" ? ago(i === 10 ? 0 : 1, i) : ago(40 - i), createdAt: ago(45 - i),
    };
  });

  const settings = {
    prices: { hospedaria: 500, hotel: 1500, residencial: 1000, casa_passagem: 1000, esplanada: 1000 } as Record<CategoryKey, number>,
    reservationMinutes: 60, termsVersion: "1.0",
  };

  const clientNames = ["Ana Silva", "Carlos Neto", "Mariana Costa", "Pedro Lopes", "Sofia Gomes", "João Baptista", "Luísa Fernandes", "Manuel Dias", "Teresa Cruz", "António Pinto", "Helena Sousa", "Rui Almeida", "Inês Tavares", "Paulo Santos", "Diana Ribeiro", "Hugo Martins", "Cátia Rocha", "Nelson Vaz"];
  const clients = clientNames.map((name, i) => ({
    id: `c${i + 1}`, name, phone: `93${i}${200000 + i * 5113}`.slice(0, 9), email: i === 0 ? "demo@placa.ao" : `${name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}${i}@mail.ao`,
    passwordHash: pw, status: (i === 15 ? "blocked" : "active") as "active" | "blocked", acceptedTermsVersion: "1.0", createdAt: ago(Math.floor(r() * 50) + 2),
  }));

  const catKeys = Object.keys(CATEGORIES) as CategoryKey[];
  const searches: Search[] = [];
  const payments: Payment[] = [];
  const reservations: Reservation[] = [];
  const publicProps = properties.filter((p) => p.status === "public");
  for (let i = 0; i < 180; i++) {
    const c = pick(clients);
    const day = Math.floor(Math.pow(r(), 1.4) * 30);
    const createdAt = ago(day, Math.floor(r() * 12));
    const category = pick(catKeys);
    const sid = `s${i + 1}`;
    searches.push({ id: sid, clientId: c.id, category, zone: pick(ZONES), results: 2 + Math.floor(r() * 8), createdAt });
    if (r() < 0.62) {
      const roll = r();
      const status = roll < 0.82 ? "confirmed" : roll < 0.92 ? "pending" : "expired";
      payments.push({
        id: `pg${payments.length + 1}`, clientId: c.id, searchId: sid, category, amount: settings.prices[category],
        method: r() < 0.6 ? "multicaixa_express" : "reference", status, reference: String(100000000 + Math.floor(r() * 899999999)),
        createdAt, ...(status === "confirmed" ? { confirmedAt: createdAt } : {}),
      });
      if (status === "confirmed" && r() < 0.65) {
        const cand = publicProps.filter((p) => p.category === category);
        const prop = cand.length ? pick(cand) : pick(publicProps);
        const roll2 = r();
        const rs = day > 1 ? (roll2 < 0.5 ? "completed" : roll2 < 0.7 ? "checked_in" : roll2 < 0.82 ? "expired" : roll2 < 0.92 ? "cancelled" : "rejected") : "requested";
        reservations.push({
          id: `rv${reservations.length + 1}`, clientId: c.id, propertyId: prop.id, roomId: prop.rooms[0].id, status: rs as Reservation["status"],
          createdAt, expiresAt: new Date(new Date(createdAt).getTime() + 60 * 6e4).toISOString(), updatedAt: createdAt,
        });
      }
    }
  }
  // Uma reserva a decorrer agora, para ver a contagem decrescente
  reservations.push({
    id: `rv${reservations.length + 1}`, clientId: "c1", propertyId: "p1", roomId: "r1a", status: "requested",
    createdAt: new Date(now - 12 * 6e4).toISOString(), expiresAt: new Date(now + 48 * 6e4).toISOString(), updatedAt: new Date(now - 12 * 6e4).toISOString(),
  });

  return {
    admins: [{ id: "a1", name: "Administrador PLACA", email: "admin@placa.ao", passwordHash: hashPassword("admin123") }],
    clients, owners, properties, reservations, payments, searches, settings,
    audit: [{ id: "au1", at: ago(0, 1), actor: "Sistema", action: "Dados de demonstração criados", target: "—" }],
  };
}

