import {
  SellerInventoryClient,
  type InventoryRow,
} from "@/components/seller/SellerInventoryClient";
import { requireApprovedSeller } from "@/lib/auth";
import { getSellerProducts } from "@/services/marketplace";

export default async function SellerInventoryPage() {
  const seller = await requireApprovedSeller();
  const products = await getSellerProducts(seller.sellerProfile.id);

  const initialInventory: InventoryRow[] = products.flatMap((p) =>
    p.offers.map((offer) => ({
      offerId: offer.id,
      productName: p.name,
      price: offer.price,
      stock: offer.stock,
    }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">Inventory</h1>
        <p className="mt-1 text-sm text-muted">
          Monitor low-stock thresholds and update available units.
        </p>
      </div>
      <SellerInventoryClient initialInventory={initialInventory} />
    </div>
  );
}
