import type { CompareProduct } from "@/types";

export async function fetchComparedProducts(
  ids: string[],
  signal?: AbortSignal
): Promise<CompareProduct[]> {
  if (ids.length === 0) return [];
  const params = new URLSearchParams();
  ids.forEach((id) => params.append("id", id));
  const response = await fetch(`/api/compare?${params.toString()}`, {
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Products could not be loaded right now.");
  }
  const payload = (await response.json()) as { products?: CompareProduct[] };
  const byId = new Map((payload.products ?? []).map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}
