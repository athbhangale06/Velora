import { Suspense } from "react";
import { ModerationClient } from "@/components/admin/ModerationClient";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { getAllProductsForModeration } from "@/services/marketplace";

function AdminModerationFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-60" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminModerationPage() {
  return (
    <Suspense fallback={<AdminModerationFallback />}>
      <AdminModerationContent />
    </Suspense>
  );
}

async function AdminModerationContent() {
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
