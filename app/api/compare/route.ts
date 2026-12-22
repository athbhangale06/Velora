import { getCompareProductsByIds } from "@/services/catalog";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const ids = [...new Set(url.searchParams.getAll("id").filter(Boolean))];
  if (ids.length > 4) {
    return Response.json(
      { error: "You can compare up to 4 products." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  try {
    const products = await getCompareProductsByIds(ids);
    return Response.json(
      { products },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return Response.json(
      { error: "Products could not be loaded right now." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
