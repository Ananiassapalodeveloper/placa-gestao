import { getDb } from "@/lib/db";
import { createPayment } from "@/lib/domain";
import type { PaymentMethod } from "@/lib/types";
import { body, fail, ok, session } from "@/lib/api";

/** POST { searchId, method } → gera a referência / pedido Multicaixa Express. A app NÃO tem botão "já paguei": consulta o estado. */
export async function POST(req: Request) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  const b = await body<{ searchId?: string; method?: PaymentMethod }>(req);
  if (b.method !== "multicaixa_express" && b.method !== "reference") return fail("Método inválido.");
  const res = await createPayment(s.sub, b.searchId ?? "", b.method);
  if ("payment" in res) return ok({ payment: res.payment }, 201);
  return fail(res.error ?? "Erro");
}

/** GET → histórico de pagamentos do cliente (inclui referências pendentes para continuar). */
export async function GET(req: Request) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  return ok({ payments: (await getDb()).payments.filter((p) => p.clientId === s.sub) });
}
