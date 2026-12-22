import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogSkeleton } from "@/components/product/CatalogSkeleton";
import { ProductListingClient } from "@/components/product/ProductListingClient";
import { getAllBrands, getCategories, getProducts } from "@/services/catalog";

export const metadata: Metadata = {
  title: "All Products",
  description:
    "Browse curated electronics, fashion, and lifestyle essentials from verified Indian sellers on VELORA.",
};

export default function ProductsPage() {
  return <Suspense fallback={<CatalogSkeleton />}><ProductsContent /></Suspense>;
}

async function ProductsContent() {
  const [products, categories, brands] = await Promise.all([
    getProducts(),
    getCategories(false),
    getAllBrands(),
  ]);

  return <ProductListingClient products={products} categories={categories} brands={brands} title="All Products" subtitle="Compare verified Indian sellers, pricing in INR, and delivery estimates." />;
}
