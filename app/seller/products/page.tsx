import {
  SellerProductsClient,
  type SellerProductRow,
} from "@/components/seller/SellerProductsClient";
import { requireApprovedSeller } from "@/lib/auth";
import { getSellerProducts } from "@/services/marketplace";

export default async function SellerProductsPage() {
  const seller = await requireApprovedSeller();
  const products = await getSellerProducts(seller.sellerProfile.id);

  const initialRows: SellerProductRow[] = products.flatMap((p) =>
    p.offers.map((offer) => ({
      id: offer.id,
      name: p.name,
      brand: p.brand,
      categorySlug: p.categorySlug,
      price: offer.price,
      originalPrice: offer.originalPrice,
      stock: offer.stock,
      status: offer.status === "ACTIVE" ? "active" : "draft",
    }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">Products</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your active offers and create new listings.
        </p>
      </div>
      <SellerProductsClient initialRows={initialRows} />
    </div>
  );
}
