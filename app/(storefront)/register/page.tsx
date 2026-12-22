import type { Metadata } from "next";
import { AuthFormClient } from "@/components/commerce/AuthFormClient";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a VELORA marketplace account.",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <AuthFormClient mode="register" />
    </div>
  );
}
