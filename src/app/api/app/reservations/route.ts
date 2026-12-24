import { getDb } from "@/lib/db";
import { createReservation } from "@/lib/domain";
import { body, fail, ok, session } from "@/lib/api";

/** POST { propertyId, roomId } → cria a reserva (solicitada, com limite de N min). */
export async function POST(req: Request) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  const b = await body<{ propertyId?: string; roomId?: string }>(req);
  const res = await createReservation(s.sub, b.propertyId ?? "", b.roomId ?? "");
  if ("reservation" in res) return ok({ reservation: res.reservation }, 201);
  return fail(res.error ?? "Erro", 409);
}

/** GET → reservas do cliente com estado actual. */
export async function GET(req: Request) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  return ok({ reservations: (await getDb()).reservations.filter((r) => r.clientId === s.sub) });
}
