"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product, SiteSettings } from "@/lib/types";
import { discount, formatPrice } from "@/lib/format";
import { FINAL_SALE } from "@/lib/policies";
import { isUploaded } from "@/lib/upload";
import { useCart } from "@/components/providers/CartProvider";
import Icon, { type IconName } from "@/components/ui/Icon";
import { Fade, Presence } from "@/components/ui/Motion";
import DealTag from "./DealTag";
import QuantityStepper from "./QuantityStepper";
import ShareButton from "./ShareButton";
import WishButton from "./WishButton";

const FEW_LEFT = 10;

/** True while the buttons are scrolled out of view above, except at the very end of the page (the footer). */
function useScrolledPast(buttons: React.RefObject<HTMLDivElement | null>) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = buttons.current;
    const footer = document.querySelector("footer");
    if (!el) return;
    let above = false;
    let atEnd = false;
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === el) above = !e.isIntersecting && e.boundingClientRect.top < 0;
        else atEnd = e.isIntersecting;
      }
      setPast(above && !atEnd);
    });
    watch.observe(el);
    if (footer) watch.observe(footer);
    return () => watch.disconnect();
  }, [buttons]);
  // the chat buttons step up to make room (globals.css)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-buybar", past);
    return () => document.documentElement.removeAttribute("data-buybar");
  }, [past]);
  return past;
}

export default function AddToCart({ product, delivery }: { product: Product; delivery: Pick<SiteSettings, "freeShippingAbove" | "dispatchNote" | "deliveryNote" | "returnNote"> }) {
  const { add, buyNow } = useCart();
  const [sku, setSku] = useState(product.variants[0].sku);
  const [qty, setQty] = useState(1);
  const buttons = useRef<HTMLDivElement>(null);
  const past = useScrolledPast(buttons);
  const v = product.variants.find((x) => x.sku === sku) ?? product.variants[0];
  const off = discount(v.price, v.mrp);
  const inStock = v.stock > 0;
  const few = inStock && v.stock <= FEW_LEFT;
  const count = Math.min(qty, Math.max(1, v.stock)); // sizes can have different stock
  const item = { slug: product.slug, sku: v.sku, name: product.name, label: v.label, price: v.price, mrp: v.mrp, image: product.images[0] };

  const free = delivery.freeShippingAbove;
  const times = [delivery.dispatchNote, delivery.deliveryNote].map((x) => x?.trim().replace(/\.$/, "")).filter(Boolean).join(". ");
  const notes: { icon: IconName; title: string; text: string; link?: string }[] = [
    { icon: "truck", title: free && v.price * count >= free ? "Free delivery" : free ? `Free delivery above ${formatPrice(free)}` : "Delivery across India", text: times || "We deliver across India.", link: "/policies/shipping" },
    { icon: "card", title: "Secure payment", text: "UPI, cards, netbanking, and cash on delivery on eligible orders" },
    { icon: "shield", title: "Please check before you pay", text: delivery.returnNote?.trim() || FINAL_SALE, link: "/policies/returns" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-4xl font-semibold tracking-tight">{formatPrice(v.price)}</p>
        {off > 0 && (
          <>
            <p className="text-muted">
              MRP <span className="line-through">{formatPrice(v.mrp)}</span>
            </p>
            <DealTag tone="deal" className="self-center">-{off}%</DealTag>
          </>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">Inclusive of all taxes</p>

      {product.variants.length > 1 ? (
        <fieldset className="mt-7">
          <legend className="mb-3 text-[15px] font-semibold">Size</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {product.variants.map((x) => (
              <button
                key={x.sku}
                type="button"
                onClick={() => setSku(x.sku)}
                aria-pressed={x.sku === sku}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${x.sku === sku ? "border-brand bg-brand-soft/50 ring-1 ring-brand" : "border-line hover:border-muted"}`}
              >
                <span>
                  <span className="block font-medium">{x.label}</span>
                  {x.stock <= 0 && <span className="text-xs text-muted">Out of stock</span>}
                </span>
                <span className="text-sm text-muted">{formatPrice(x.price)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        v.label && (
          <p className="mt-6 text-[15px]">
            <span className="text-muted">Size</span> <span className="font-semibold">{v.label}</span>
          </p>
        )
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <QuantityStepper value={qty} onChange={(n) => setQty(Math.max(1, n))} max={Math.max(1, Math.min(20, v.stock))} />
        <p className={`flex items-center gap-2 text-sm font-medium ${few ? "text-[#7a4a00]" : inStock ? "text-[#0b6b2e]" : "text-muted"}`}>
          <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
          {inStock ? (few ? `Only ${v.stock} left` : "In stock") : "Out of stock, back soon"}
        </p>
        <span className="ml-auto flex gap-2">
          <WishButton slug={product.slug} name={product.name} />
          <ShareButton name={product.name} />
        </span>
      </div>

      <div ref={buttons} className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" disabled={!inStock} onClick={() => add(item, count)} className={`btn btn-ghost !h-13 !border-brand !text-brand ${inStock ? "" : "col-span-2"}`}>
          {inStock ? "Add to cart" : "Out of stock"}
        </button>
        {inStock && (
          <button type="button" onClick={() => buyNow(item, count)} className="btn btn-brand !h-13">
            Buy now
          </button>
        )}
      </div>

      <ul className="mt-7 divide-y divide-line/70 rounded-[22px] border border-line/70 px-5">
        {notes.map((n) => (
          <li key={n.icon} className="flex gap-4 py-4">
            <Icon name={n.icon} className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <div className="text-sm">
              <p className="font-semibold">{n.title}</p>
              <p className="mt-0.5 leading-relaxed text-muted">
                {n.text}{" "}
                {n.link && (
                  <Link href={n.link} className="whitespace-nowrap text-brand hover:underline">
                    Details ›
                  </Link>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {/* stays at hand while reading further down */}
      <Presence>
        {past && inStock && (
          <Fade className="fixed inset-x-0 bottom-0 z-[60] border-t border-line/70 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur">
            <div className="container-x flex items-center gap-3 py-3">
              <span className="relative hidden h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-bone sm:block">
                <Image src={product.images[0]} unoptimized={isUploaded(product.images[0])} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <p className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-sm font-semibold">{product.name}</span>
                <span className="text-sm text-muted">
                  {formatPrice(v.price)}
                  {v.label && ` · ${v.label}`}
                </span>
              </p>
              <button type="button" onClick={() => add(item, count)} className="btn btn-ghost !hidden !h-11 sm:!inline-flex">
                Add to cart
              </button>
              <button type="button" onClick={() => buyNow(item, count)} className="btn btn-brand !h-11">
                Buy now
              </button>
            </div>
          </Fade>
        )}
      </Presence>
    </div>
  );
}
