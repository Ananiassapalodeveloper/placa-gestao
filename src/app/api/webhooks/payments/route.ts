import { confirmPayment } from "@/lib/domain";
import { body, fail, ok } from "@/lib/api";

/**
 * Webhook do gateway (Multicaixa/EMIS). POST { reference } com cabeçalho x-webhook-secret.
 * Em produção, valide a assinatura do gateway; aqui usa-se um segredo partilhado (PLACA_WEBHOOK_SECRET).
 */
export async function POST(req: Request) {
  if (req.headers.get("x-webhook-secret") !== (process.env.PLACA_WEBHOOK_SECRET ?? "placa-webhook-dev")) return fail("Não autorizado.", 401);
  const b = await body<{ reference?: string }>(req);
  const res = await confirmPayment({ reference: b.reference ?? "" }, "Gateway");
  if ("payment" in res && res.payment) return ok({ status: "confirmed" });
  return fail(res.error ?? "Erro", "notFound" in res ? 404 : 400);
}
