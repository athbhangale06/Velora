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
  title: "Electronics & Technology",
  description:
    "Precision audio, mechanical keyboards, smartwatches, and everyday computing from verified Indian sellers.",
};

export default function ElectronicsPage() {
  return <Suspense fallback={<CatalogSkeleton />}><ElectronicsContent /></Suspense>;
}

async function ElectronicsContent() {
  const [category, products, categories, brands] = await Promise.all([
    getCategoryBySlug("electronics"),
    getProducts({ category: "electronics" }),
    getCategories(false),
    getAllBrands("electronics"),
  ]);

  return (
      <ProductListingClient
        products={products}
        categories={categories}
        brands={brands}
        lockedCategory="electronics"
        title={category?.name ?? "Electronics & Technology"}
        subtitle={
          category?.description ??
          "Precision audio, everyday computing, and considered personal tech."
        }
      />
  );
}
