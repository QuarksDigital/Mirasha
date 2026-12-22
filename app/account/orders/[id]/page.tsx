import type { Metadata } from "next";
import { Suspense } from "react";
import OrderView from "@/components/account/OrderView";
import { getProducts, getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

export default async function OrderPage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()]);
  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x pb-32 pt-8 md:pt-10">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[36px] bg-bone" />}>
          <OrderView settings={settings} products={products} />
        </Suspense>
      </div>
    </div>
  );
}
