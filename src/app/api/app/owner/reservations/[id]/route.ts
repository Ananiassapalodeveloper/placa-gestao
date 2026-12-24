import { setReservationStatus } from "@/lib/domain";
import type { ReservationStatus } from "@/lib/types";
import { body, fail, ok, session } from "@/lib/api";

/** PATCH { status: "checked_in" | "rejected" | "completed" } — os "2 cliques" do proprietário. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = session(req, "owner");
  if (!s) return fail("Não autenticado.", 401);
  const b = await body<{ status?: ReservationStatus }>(req);
  if (!b.status || !["checked_in", "rejected", "completed"].includes(b.status)) return fail("Estado inválido.");
  const res = await setReservationStatus((await params).id, b.status, { ownerId: s.sub });
  return "reservation" in res ? ok({ reservation: res.reservation }) : fail(res.error ?? "Erro", 409);
}
