export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-4 w-56 animate-pulse rounded bg-sage-soft" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 aspect-[4/5] animate-pulse rounded-[8px] bg-sage-soft" />
        <div className="lg:col-span-6 space-y-4">
          <div className="h-8 w-3/4 animate-pulse rounded bg-sage-soft" />
          <div className="h-24 w-full animate-pulse rounded-[8px] bg-sage-soft" />
          <div className="h-40 w-full animate-pulse rounded-[8px] bg-sage-soft" />
        </div>
      </div>
    </div>
  );
}
