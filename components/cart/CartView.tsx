"use client";

import Link from "next/link";
import { useCart } from "@/components/providers/CartProvider";
import ProductRow from "@/components/product/ProductRow";
import { formatPrice } from "@/lib/format";
import type { Product, SiteSettings } from "@/lib/types";
import { useCoupons } from "./useCoupons";
import { useQuote } from "./useQuote";
import OrderSummary from "./OrderSummary";

export default function CartView({ products, settings }: { products: Product[]; settings: SiteSettings }) {
  const { items, remove, ready, count } = useCart();
  const { quote, error } = useQuote(items);
  const coupons = useCoupons();

  if (!ready) return <p className="mt-10 text-muted">Loading…</p>;

  if (items.length === 0) {
    return (
      <div className="mt-10">
        <p className="text-xl text-muted">Your cart is empty.</p>
        <Link href="/shop" className="btn btn-brand mt-8">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <ul className="divide-y divide-line/70 border-y border-line/70">
        {items.map((item) => {
          const product = products.find((p) => p.slug === item.slug);
          return product ? (
            <ProductRow key={item.sku} product={product} item={item} settings={settings} coupon={coupons?.[0]} />
          ) : (
            <li key={item.sku} className="flex items-center justify-between gap-4 py-6 text-sm">
              <span>
                <b>{item.name}</b> is no longer sold.
              </span>
              <button type="button" onClick={() => remove(item.sku)} className="text-[#0a6780] hover:underline">
                Delete
              </button>
            </li>
          );
        })}
      </ul>
      <OrderSummary quote={quote} error={error}>
        <Link href="/checkout" className="btn mt-6 w-full bg-[#f4c430] text-[#1d1d1f] hover:bg-[#e6b41f]">
          Proceed to buy ({count} {count === 1 ? "item" : "items"})
        </Link>
        {quote && settings.freeShippingAbove && quote.subtotal < settings.freeShippingAbove && (
          <p className="mt-3 text-center text-xs text-[#0a6780]">Add {formatPrice(settings.freeShippingAbove - quote.subtotal)} more for free delivery</p>
        )}
      </OrderSummary>
    </div>
  );
}
