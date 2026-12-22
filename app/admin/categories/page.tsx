import { Suspense } from "react";
import { CategoriesAdminClient } from "@/components/admin/CategoriesAdminClient";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/services/catalog";

function AdminCategoriesFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminCategoriesFallback />}>
      <AdminCategoriesContent />
    </Suspense>
  );
}

async function AdminCategoriesContent() {
  await requireAdmin();
  const categories = await getCategories(true);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Category Management
        </h1>
        <p className="mt-1 text-sm text-muted">
          Add, rename, or toggle marketplace departments.
        </p>
      </div>
      <CategoriesAdminClient initialCategories={categories} />
    </div>
  );
}
