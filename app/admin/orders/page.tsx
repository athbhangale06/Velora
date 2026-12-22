import { Suspense } from "react";
import { SellerOrdersClient } from "@/components/seller/SellerOrdersClient";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function AdminOrdersFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-60" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminOrdersFallback />}>
      <AdminOrdersContent />
    </Suspense>
  );
}

async function AdminOrdersContent() {
  await requireAdmin();

  const items = await prisma.orderItem.findMany({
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
        <h1 className="font-editorial text-3xl text-charcoal">
          Order Management
        </h1>
        <p className="mt-1 text-sm text-muted">
          Filter and manage fulfilment across marketplace orders.
        </p>
      </div>
      <SellerOrdersClient initialItems={mapped} />
    </div>
  );
}
