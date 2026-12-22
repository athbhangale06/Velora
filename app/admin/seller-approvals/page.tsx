import { Suspense } from "react";
import { SellerApprovalsClient } from "@/components/admin/SellerApprovalsClient";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { getSellers } from "@/services/marketplace";

function AdminSellerApprovalsFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-60" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminSellerApprovalsPage() {
  return (
    <Suspense fallback={<AdminSellerApprovalsFallback />}>
      <AdminSellerApprovalsContent />
    </Suspense>
  );
}

async function AdminSellerApprovalsContent() {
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
