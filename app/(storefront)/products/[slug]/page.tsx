import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import {
  getProductBySlug,
  getRelatedProducts,
  getReviewsByProductId,
} from "@/services/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} | VELORA`,
      description: product.shortDescription,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const [reviews, related] = await Promise.all([
    getReviewsByProductId(product.id),
    getRelatedProducts(product, 4),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-charcoal">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/${product.categorySlug}`} className="hover:text-charcoal">
          {product.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-charcoal">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} reviews={reviews} />

      {related.length > 0 && (
        <section className="mt-12 border-t border-border pt-10">
          <h2 className="font-editorial text-2xl text-charcoal">
            Related Products
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
