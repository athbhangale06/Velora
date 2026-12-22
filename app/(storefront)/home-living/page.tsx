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
  title: "Home & Living",
  description: "Explore considered home and living essentials in the VELORA catalogue.",
};

export default function HomeLivingPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <HomeLivingContent />
    </Suspense>
  );
}

async function HomeLivingContent() {
  const [category, products, categories, brands] = await Promise.all([
    getCategoryBySlug("home-living"),
    getProducts({ category: "home-living" }),
    getCategories(false),
    getAllBrands("home-living"),
  ]);

  return (
    <ProductListingClient
      products={products}
      categories={categories}
      brands={brands}
      lockedCategory="home-living"
      title={category?.name ?? "Home & Living"}
      subtitle={category?.description ?? "Considered essentials for home and living."}
    />
  );
}
