import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { getProducts, getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x pb-32 pt-8 md:pt-10">
        <h1 className="headline text-4xl md:text-5xl">Shopping cart</h1>
        <CartView products={products} settings={settings} />
      </div>
    </div>
  );
}
