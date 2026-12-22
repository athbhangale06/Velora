import React from "react";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { CompareTray } from "@/components/product/CompareTray";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StorefrontShell>
      {children}
      <CompareTray />
    </StorefrontShell>
  );
}
