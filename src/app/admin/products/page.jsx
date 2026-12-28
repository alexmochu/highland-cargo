"use client";
import { Suspense } from "react";
import ProductsTab from "@/components/admin/Tabs/ProductsTab";

export default function AdminProductsPage() {
  return (
    <Suspense>
      <ProductsTab />
    </Suspense>
  );
}
