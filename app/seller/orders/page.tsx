import { SellerOrdersClient } from "@/components/seller/SellerOrdersClient";
import { requireApprovedSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SellerOrdersPage() {
  const seller = await requireApprovedSeller();
  const items = await prisma.orderItem.findMany({
    where: { sellerId: seller.sellerProfile.id },
    include: {
      order: {
        select: {
          orderNumber: true,
          createdAt: true,
          addressSnapshot: true,
          profile: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const mapped = items.map((item) => {
    const addr = item.order.addressSnapshot as { city?: string } | null;
    return {
      id: item.id,
      orderNumber: item.order.orderNumber,
      createdAt: item.order.createdAt.toISOString().slice(0, 10),
      customerName: item.order.profile.name,
      city: addr?.city ?? "India",
      productName: item.productName,
      quantity: item.quantity,
      totalInr: Math.round((item.unitPricePaise * item.quantity) / 100),
      fulfilmentStatus: item.fulfilmentStatus,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">Orders</h1>
        <p className="mt-1 text-sm text-muted">
          Manage fulfilment for order items belonging to your store.
        </p>
      </div>
      <SellerOrdersClient initialItems={mapped} />
    </div>
  );
}
