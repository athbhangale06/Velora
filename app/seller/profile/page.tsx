import { SellerProfileClient } from "@/components/seller/SellerProfileClient";
import { requireApprovedSeller } from "@/lib/auth";

export default async function SellerProfilePage() {
  const user = await requireApprovedSeller();
  const sp = user.sellerProfile;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Store Profile
        </h1>
        <p className="mt-1 text-sm text-muted">
          Update how your store appears on VELORA product pages.
        </p>
      </div>
      <SellerProfileClient
        seller={{
          id: sp.id,
          slug: sp.slug,
          name: sp.businessName,
          city: sp.city,
          state: sp.state,
          rating: sp.rating,
          reviewCount: sp.reviewCount,
          joinedYear: sp.joinedYear,
          verified: sp.status === "APPROVED",
          status: "approved",
          description: sp.description,
          responseTime: sp.responseTime,
          categories: [],
        }}
      />
    </div>
  );
}
