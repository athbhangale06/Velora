import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogSkeleton } from "@/components/product/CatalogSkeleton";
import { ProductListingClient } from "@/components/product/ProductListingClient";
import {
  getAllBrands,
  getCategories,
  getCategoryBySlug,
  getProducts,
} from "@/services/catalog";

export const metadata: Metadata = {
  title: "Fashion & Lifestyle",
  description:
    "Breathable European flax linen, organic cotton staples, and handcrafted everyday carry from Indian makers.",
};

export default function FashionPage() {
  return <Suspense fallback={<CatalogSkeleton />}><FashionContent /></Suspense>;
}

async function FashionContent() {
  const [category, products, categories, brands] = await Promise.all([
    getCategoryBySlug("fashion"),
    getProducts({ category: "fashion" }),
    getCategories(false),
    getAllBrands("fashion"),
  ]);

  return (
      <ProductListingClient
        products={products}
        categories={categories}
        brands={brands}
        lockedCategory="fashion"
        title={category?.name ?? "Fashion & Lifestyle"}
        subtitle={
          category?.description ??
          "Breathable natural fabrics, structured carry goods, and timeless daily essentials."
        }
      />
  );
}
