export function CatalogSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading products">
      <div className="h-8 w-48 animate-pulse rounded-[8px] bg-sage-soft" />
      <div className="mt-2 h-4 w-72 animate-pulse rounded-[8px] bg-sage-soft" />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="h-64 animate-pulse rounded-[8px] bg-sage-soft" />
          <div className="h-40 animate-pulse rounded-[8px] bg-sage-soft" />
        </div>
        <div className="lg:col-span-9 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-surface p-4 space-y-3">
              <div className="aspect-[4/5] w-full animate-pulse rounded-[8px] bg-sage-soft" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-sage-soft" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-sage-soft" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
