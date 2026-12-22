import { formatINR } from "@/lib/format";

const MONTHLY_SALES = [
  { month: "Jul", revenue: 142000, orders: 14 },
  { month: "Aug", revenue: 168000, orders: 17 },
  { month: "Sep", revenue: 195000, orders: 19 },
  { month: "Oct", revenue: 248000, orders: 24 },
  { month: "Nov", revenue: 279000, orders: 27 },
  { month: "Dec", revenue: 263990, orders: 25 },
];

export default function SellerSalesPage() {
  const maxRevenue = Math.max(...MONTHLY_SALES.map((m) => m.revenue));
  const totalRevenue = MONTHLY_SALES.reduce((s, m) => s + m.revenue, 0);
  const totalOrders = MONTHLY_SALES.reduce((s, m) => s + m.orders, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Sales Summary
        </h1>
        <p className="mt-1 text-sm text-muted">
          6-month sample revenue and order volume (mock data).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">6-Month Revenue</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {formatINR(totalRevenue)}
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Total Orders</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {totalOrders}
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Average Order Value</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {formatINR(totalRevenue / totalOrders)}
          </p>
        </div>
      </div>

      {/* Pure CSS Bar Chart */}
      <section className="rounded-[8px] border border-border bg-surface p-6">
        <h2 className="text-base font-semibold text-charcoal">
          Monthly Revenue (INR)
        </h2>
        <div className="mt-6 flex h-56 items-end gap-3 sm:gap-6">
          {MONTHLY_SALES.map((item) => {
            const heightPct = Math.round((item.revenue / maxRevenue) * 100);
            return (
              <div
                key={item.month}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <span className="text-[11px] font-medium text-muted">
                  {formatINR(item.revenue)}
                </span>
                <div className="flex h-40 w-full items-end rounded-[6px] bg-sage-soft p-1">
                  <div
                    className="w-full rounded-[4px] bg-emerald transition-all duration-200"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-charcoal">
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
