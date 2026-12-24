import { getImage } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{24}\.(jpg|png|webp)$/.test(file)) return new Response("Not found", { status: 404 });
  const img = await getImage(file);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), { headers: { "content-type": img.mime, "cache-control": "public, max-age=31536000, immutable" } });
}
