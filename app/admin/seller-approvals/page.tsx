import { SellerApprovalsClient } from "@/components/admin/SellerApprovalsClient";
import { requireAdmin } from "@/lib/auth";
import { getSellers } from "@/services/marketplace";

export default async function AdminSellerApprovalsPage() {
  await requireAdmin();
  const sellers = await getSellers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Seller Approvals
        </h1>
        <p className="mt-1 text-sm text-muted">
          Approve or reject seller onboarding applications.
        </p>
      </div>
      <SellerApprovalsClient initialSellers={sellers} />
    </div>
  );
}
