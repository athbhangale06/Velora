import type { Metadata } from "next";
import { SellerRegisterClient } from "@/components/commerce/SellerRegisterClient";

export const metadata: Metadata = {
  title: "Apply as a Seller",
  description: "Submit a seller application to list products on VELORA.",
};

export default function SellerRegisterPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SellerRegisterClient />
    </div>
  );
}
