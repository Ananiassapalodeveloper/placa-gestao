import { runSearch } from "@/lib/domain";
import { CATEGORIES, ZONES, type CategoryKey } from "@/lib/types";
import { body, fail, ok, session } from "@/lib/api";

/** POST { category, zone } → regista a pesquisa e devolve resultados GRÁTIS (sem nome, contacto nem localização exacta). */
export async function POST(req: Request) {
  const s = session(req, "client");
  if (!s) return fail("Não autenticado.", 401);
  const b = await body<{ category?: string; zone?: string }>(req);
  if (!b.category || !(b.category in CATEGORIES)) return fail("Categoria inválida.");
  if (!b.zone || !(ZONES as readonly string[]).includes(b.zone)) return fail("Zona inválida.");
  return ok(await runSearch(s.sub, b.category as CategoryKey, b.zone));
}
