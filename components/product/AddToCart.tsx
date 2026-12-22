"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product, SiteSettings } from "@/lib/types";
import { discount, formatPrice } from "@/lib/format";
import { useCart } from "@/components/providers/CartProvider";
import QuantityStepper from "./QuantityStepper";
import ShareButton from "./ShareButton";
import WishButton from "./WishButton";

export default function AddToCart({ product, delivery }: { product: Product; delivery: Pick<SiteSettings, "freeShippingAbove" | "dispatchNote" | "deliveryNote" | "returnNote"> }) {
  const { add, buyNow } = useCart();
  const [sku, setSku] = useState(product.variants[0].sku);
  const [qty, setQty] = useState(1);
  const v = product.variants.find((x) => x.sku === sku) ?? product.variants[0];
  const off = discount(v.price, v.mrp);
  const inStock = v.stock > 0;
  const count = Math.min(qty, Math.max(1, v.stock)); // sizes can have different stock
  const item = { slug: product.slug, sku: v.sku, name: product.name, label: v.label, price: v.price, mrp: v.mrp, image: product.images[0] };

  return (
    <div>
      {product.variants.length > 1 && (
        <fieldset className="mb-8">
          <legend className="mb-3 text-[15px] font-semibold">Size</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {product.variants.map((x) => (
              <button
                key={x.sku}
                type="button"
                onClick={() => setSku(x.sku)}
                aria-pressed={x.sku === sku}
                className={`flex items-center justify-between rounded-2xl border px-4 py-4 text-left transition-colors ${
                  x.sku === sku ? "border-brand ring-1 ring-brand" : "border-line hover:border-muted"
                }`}
              >
                <span className="font-medium">{x.label}</span>
                <span className="text-sm text-muted">{formatPrice(x.price)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex items-baseline gap-3">
        <p className="text-3xl font-semibold tracking-tight">{formatPrice(v.price)}</p>
        {off > 0 && (
          <>
            <p className="text-muted line-through">{formatPrice(v.mrp)}</p>
            <p className="text-sm font-medium text-gold">Save {off}%</p>
          </>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">Inclusive of all taxes</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <QuantityStepper value={qty} onChange={(n) => setQty(Math.max(1, n))} max={Math.max(1, Math.min(20, v.stock))} />
        <WishButton slug={product.slug} name={product.name} />
        <ShareButton name={product.name} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" disabled={!inStock} onClick={() => add(item, count)} className={`btn btn-ghost h-12 ${inStock ? "" : "col-span-2"}`}>
          {inStock ? "Add to cart" : "Out of stock"}
        </button>
        {inStock && (
          <button type="button" onClick={() => buyNow(item, count)} className="btn btn-brand h-12">
            Buy now
          </button>
        )}
      </div>
      <p className="mt-4 text-sm text-muted">{inStock ? (v.stock <= 10 ? `Only ${v.stock} left.` : "In stock.") : "Restocking soon."}</p>
      <ul className="mt-5 space-y-2.5 rounded-[22px] bg-bone p-5 text-sm">
        {[
          delivery.freeShippingAbove && `Free delivery on orders over ${formatPrice(delivery.freeShippingAbove)}`,
          [delivery.dispatchNote, delivery.deliveryNote].filter(Boolean).join(". "),
          delivery.returnNote,
          "UPI, cards, netbanking and cash on delivery",
        ]
          .filter(Boolean)
          .map((x) => (
            <li key={String(x)} className="flex gap-2.5">
              <span className="text-brand" aria-hidden>
                ✓
              </span>
              {x}
            </li>
          ))}
        <li>
          <Link href="/policies/returns" className="text-brand hover:underline">
            Shipping and return details ›
          </Link>
        </li>
      </ul>
    </div>
  );
}
