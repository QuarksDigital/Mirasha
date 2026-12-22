import type { Metadata } from "next";
import ShopGrid from "@/components/shop/ShopGrid";
import { getCategories, getProducts } from "@/lib/api";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/shop",
  title: "Shop all products",
  description: "Shop Mirasha's Ayurvedic and modern wellness range and money-saving combos: Shilajit, collagen, magnesium, vitamin B12, apple cider vinegar and more.",
});

export default async function ShopPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  return (
    <div className="pt-[var(--nav)]">
      <header className="container-x pb-8 pt-8 md:pb-8 md:pt-10">
        <h1 className="headline text-5xl md:text-7xl">Shop.</h1>
        <p className="mt-4 max-w-xl text-lg text-muted md:text-xl">
          {products.filter((p) => !p.isCombo).length} formulations and {products.filter((p) => p.isCombo).length} combos.
        </p>
      </header>
      <ShopGrid products={products} categories={categories} />
    </div>
  );
}
