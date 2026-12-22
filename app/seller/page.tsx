import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { requireApprovedSeller } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function SellerOverviewPage() {
  const seller = await requireApprovedSeller();
  const sellerId = seller.sellerProfile.id;

  const [listings, orderItems] = await Promise.all([
    prisma.listing.findMany({
      where: { sellerId },
      include: { product: { select: { name: true } } },
    }),
    prisma.orderItem.findMany({
      where: { sellerId },
      include: {
        order: {
          select: { orderNumber: true, createdAt: true, profile: { select: { name: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const lowStock = listings.filter((l) => l.stock <= 7);
  const revenueInr = orderItems.reduce(
    (sum, item) => sum + Math.round((item.unitPricePaise * item.quantity) / 100),
    0
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Seller Overview
        </h1>
        <p className="mt-1 text-sm text-muted">
          {seller.sellerProfile.businessName} ({seller.sellerProfile.city}, {seller.sellerProfile.state})
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Recent Order Value</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {formatINR(revenueInr)}
          </p>
          <p className="mt-1 text-xs text-emerald">GST inclusive</p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Active Listings</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {listings.filter((l) => l.status === "ACTIVE").length}
          </p>
          <p className="mt-1 text-xs text-muted">{listings.length} total</p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Order Items</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {orderItems.length}
          </p>
          <p className="mt-1 text-xs text-muted">Latest items</p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Seller Rating</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {seller.sellerProfile.rating.toFixed(1)} / 5
          </p>
          <p className="mt-1 text-xs text-muted">
            {seller.sellerProfile.reviewCount} verified reviews
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[8px] border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-charcoal">
              Low-Stock Alerts
            </h2>
            <Link
              href="/seller/inventory"
              className="text-xs font-medium text-emerald hover:underline"
            >
              Manage inventory
            </Link>
          </div>
          <div className="mt-4 divide-y divide-border">
            {lowStock.length === 0 ? (
              <p className="py-4 text-sm text-muted">All listings have healthy stock.</p>
            ) : (
              lowStock.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-charcoal truncate">
                      {l.product.name}
                    </p>
                    <p className="text-xs text-muted">
                      {formatINR(Math.round(l.pricePaise / 100))}
                    </p>
                  </div>
                  <Badge variant="coral">{l.stock} left</Badge>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-[8px] border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-charcoal">
              Recent Order Items
            </h2>
            <Link
              href="/seller/orders"
              className="text-xs font-medium text-emerald hover:underline"
            >
              View all orders
            </Link>
          </div>
          <div className="mt-4 divide-y divide-border">
            {orderItems.length === 0 ? (
              <p className="py-4 text-sm text-muted">No orders yet.</p>
            ) : (
              orderItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-charcoal">
                      {item.order.orderNumber} &middot; {item.productName}
                    </p>
                    <p className="text-xs text-muted">
                      {item.order.profile.name} &middot; Qty {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-charcoal">
                      {formatINR(Math.round((item.unitPricePaise * item.quantity) / 100))}
                    </p>
                    <Badge variant="sage">{item.fulfilmentStatus}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
