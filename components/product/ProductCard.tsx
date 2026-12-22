"use client";

import { EditButton } from "@/components/edit/EditButton";
import { isUploaded } from "@/lib/upload";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { discount, formatPrice } from "@/lib/format";
import DealTag from "./DealTag";
import WishButton from "./WishButton";
import { useCart } from "@/components/providers/CartProvider";

export default function ProductCard({ product }: { product: Product }) {
  const { add, buyNow } = useCart();
  const v = product.variants[0];
  const off = discount(v.price, v.mrp);
  const inStock = v.stock > 0;
  const item = { slug: product.slug, sku: v.sku, name: product.name, label: v.label, price: v.price, mrp: v.mrp, image: product.images[0] };

  return (
    <article className="group flex h-full flex-col">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[5/6] overflow-hidden rounded-[18px] bg-bone md:rounded-[28px]">
        <Image
          src={product.images[0]}
          unoptimized={isUploaded(product.images[0])}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute left-2.5 right-14 top-2.5 flex flex-wrap gap-1.5 md:left-4 md:top-4">
          {product.isCombo && <DealTag tone="combo" icon="gift">Combo</DealTag>}
          {product.isBestseller && <DealTag tone="best" icon="trophy">Best seller</DealTag>}
        </div>
        {off > 0 && (
          <DealTag tone="deal" className="absolute right-2.5 top-2.5 md:right-4 md:top-4">
            -{off}%
          </DealTag>
        )}
        {product._id && <EditButton target={{ resource: "products", id: product._id }} className="absolute bottom-3 right-3" />}
        <WishButton slug={product.slug} name={product.name} className="absolute bottom-2.5 left-2.5 !h-9 !w-9 !border-transparent md:bottom-4 md:left-4" />
      </Link>

      <div className="flex flex-1 flex-col px-0.5 pt-3 md:px-1 md:pt-5">
        <p className="text-[11px] font-medium text-gold md:text-xs">{product.form}</p>
        <Link href={`/products/${product.slug}`} className="mt-1 text-[15px] font-semibold leading-snug tracking-tight hover:underline md:text-lg">
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs text-muted md:text-sm">{product.tagline}</p>

        <p className="mt-auto pt-3 text-sm md:pt-4 md:text-[15px]">
          <span className="font-semibold">{formatPrice(v.price)}</span>
          {off > 0 && <span className="ml-1.5 text-xs text-muted line-through md:ml-2 md:text-sm">{formatPrice(v.mrp)}</span>}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-medium md:gap-2 md:text-sm">
          <button
            type="button"
            onClick={() => add(item)}
            disabled={!inStock}
            className={`whitespace-nowrap rounded-full bg-bone px-1 py-2 text-brand transition-colors enabled:hover:bg-brand-soft disabled:text-muted ${inStock ? "" : "col-span-2"}`}
            aria-label={inStock ? `Add ${product.name} (${v.label}) to cart` : `${product.name} is out of stock`}
          >
            {inStock ? "Add to cart" : "Out of stock"}
          </button>
          {inStock && (
            <button type="button" onClick={() => buyNow(item)} className="whitespace-nowrap rounded-full bg-brand px-1 py-2 text-white transition-opacity hover:opacity-90" aria-label={`Buy ${product.name} (${v.label}) now`}>
              Buy now
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
