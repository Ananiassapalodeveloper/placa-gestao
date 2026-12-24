import { setReservationStatus } from "@/lib/domain";
import { fail, ok, session } from "@/lib/api";

/** DELETE → o cliente cancela uma reserva solicitada. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  const res = await setReservationStatus((await params).id, "cancelled", { clientId: s.sub });
  return "reservation" in res ? ok({ reservation: res.reservation }) : fail(res.error ?? "Erro", 409);
}
