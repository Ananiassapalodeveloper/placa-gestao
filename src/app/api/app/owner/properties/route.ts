import { getDb } from "@/lib/db";
import { createProperty, type PropertyInput } from "@/lib/domain";
import { body, fail, ok, saveImages, session } from "@/lib/api";

/** GET → alojamentos do proprietário (com estado e motivo de rejeição). */
export async function GET(req: Request) {
  const s = session(req, "owner");
  if (!s) return fail("Não autenticado.", 401);
  return ok({ properties: (await getDb()).properties.filter((p) => p.ownerId === s.sub) });
}

/** POST → regista alojamento. Fica sempre "Em revisão" até a PLACA validar as imagens. */
export async function POST(req: Request) {
  const s = session(req, "owner");
  if (!s) return fail("Não autenticado.", 401);
  const b = await body<PropertyInput>(req);
  const images = await saveImages(b.images);
  if ("error" in images) return fail(images.error);
  const res = await createProperty(s.sub, { ...b, images, rooms: (b.rooms ?? []).map((r) => ({ name: String(r.name), price: Number(r.price), total: Math.max(1, Number(r.total)) })) });
  if ("property" in res) return ok({ property: res.property, message: "Recebido. Vamos rever as imagens antes de publicar." }, 201);
  return fail(res.error ?? "Erro");
}
