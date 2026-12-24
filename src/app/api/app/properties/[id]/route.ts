import { unlockedDetails } from "@/lib/domain";
import { fail, ok, session } from "@/lib/api";

/** GET → nome, telefone, morada e coordenadas, só se o cliente tiver pagamento CONFIRMADO para a categoria. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  const res = await unlockedDetails(s.sub, (await params).id);
  return res.status === 200 ? ok(res.data) : fail(res.error, res.status);
}
