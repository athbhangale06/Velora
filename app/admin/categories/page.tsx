import { CategoriesAdminClient } from "@/components/admin/CategoriesAdminClient";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/services/catalog";

export default async function AdminCategoriesPage() {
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
