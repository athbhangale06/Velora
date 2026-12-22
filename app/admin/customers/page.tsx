import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { getCustomers } from "@/services/marketplace";

function AdminCustomersFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<AdminCustomersFallback />}>
      <AdminCustomersContent />
    </Suspense>
  );
}

async function AdminCustomersContent() {
  await requireAdmin();
  const users = await getCustomers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">Customers</h1>
        <p className="mt-1 text-sm text-muted">
          Registered marketplace accounts.
        </p>
      </div>

      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">City</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold text-right">Orders</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3.5 font-medium text-charcoal">
                  {user.name}
                </td>
                <td className="px-4 py-3.5 text-muted">{user.email}</td>
                <td className="px-4 py-3.5 text-muted">{user.city}</td>
                <td className="px-4 py-3.5">
                  <Badge variant={user.role === "seller" ? "butter" : "sage"}>
                    {user.role}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 text-right text-charcoal">
                  {user.ordersCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
