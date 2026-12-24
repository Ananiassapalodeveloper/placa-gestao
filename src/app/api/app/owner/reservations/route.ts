import { getDb } from "@/lib/db";
import { fail, ok, session } from "@/lib/api";

/** GET → reservas dos alojamentos do proprietário (nome e telefone do cliente para contactar). */
export async function GET(req: Request) {
  const s = session(req, "owner");
  if (!s) return fail("Não autenticado.", 401);
  const db = await getDb();
  const mine = new Set(db.properties.filter((p) => p.ownerId === s.sub).map((p) => p.id));
  const reservations = db.reservations.filter((r) => mine.has(r.propertyId)).map((r) => {
    const c = db.clients.find((x) => x.id === r.clientId);
    return { ...r, client: c ? { name: c.name, phone: c.phone } : null, property: db.properties.find((p) => p.id === r.propertyId)?.name };
  });
  return ok({ reservations });
}
