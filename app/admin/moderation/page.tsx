import { ModerationClient } from "@/components/admin/ModerationClient";
import { requireAdmin } from "@/lib/auth";
import { getAllProductsForModeration } from "@/services/marketplace";

export default async function AdminModerationPage() {
  await requireAdmin();
  const products = await getAllProductsForModeration();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Product Moderation
        </h1>
        <p className="mt-1 text-sm text-muted">
          Review pending and flagged catalog listings.
        </p>
      </div>
      <ModerationClient initialProducts={products} />
    </div>
  );
}
