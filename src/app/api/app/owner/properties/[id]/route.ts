import { ownerUpdateProperty, resubmitProperty } from "@/lib/domain";
import { body, fail, ok, saveImages, session } from "@/lib/api";

/**
 * PATCH { images?, rooms?: [{id, available}], paused?: boolean }
 * - images: novas fotografias → volta a "Em revisão" (nunca vai directo a público).
 * - rooms: ajustar quartos livres. paused: esconder/mostrar um alojamento já aprovado.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = session(req, "owner");
  if (!s) return fail("Não autenticado.", 401);
  const { id } = await params;
  const b = await body<{ images?: unknown; rooms?: { id: string; available: number }[]; paused?: boolean }>(req);
  if (b.images !== undefined) {
    const images = await saveImages(b.images);
    if ("error" in images) return fail(images.error);
    const r = await resubmitProperty(s.sub, id, images);
    if ("error" in r) return fail(r.error ?? "Erro", 404);
  }
  const res = await ownerUpdateProperty(s.sub, id, { rooms: b.rooms, paused: b.paused });
  return "property" in res ? ok({ property: res.property }) : fail(res.error ?? "Erro", 404);
}
