"use client";

import Image from "next/image";
import Link from "next/link";
import DealTag from "./DealTag";
import QuantityStepper from "./QuantityStepper";
import Icon from "@/components/ui/Icon";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { arrivesBy } from "@/lib/arrival";
import { discount, formatPrice } from "@/lib/format";
import type { CartItem, Product, SiteSettings } from "@/lib/types";
import { isUploaded } from "@/lib/upload";
import { toast } from "@/lib/feedback";

export type Coupon = { code: string; description: string };
const FEW_LEFT = 10;

/**
 * One product with everything a shopper wants to know at a glance: deal, stock, delivery day, coupon.
 * With `item` it is a line of the cart (quantity, delete, save for later); without, it offers to buy.
 */
export default function ProductRow({ product: p, item, settings, coupon, onRemove, note }: { product: Product; item?: CartItem; settings: SiteSettings; coupon?: Coupon; onRemove?: () => void; note?: string }) {
  const { add, buyNow, setQuantity, remove } = useCart();
  const { user, update } = useAuth();
  const v = p.variants.find((x) => x.sku === item?.sku) ?? p.variants[0];
  if (!v) return null;
  const off = discount(v.price, v.mrp);
  const inStock = v.stock > 0;
  const qty = item?.quantity ?? 1;
  const freeAbove = settings.freeShippingAbove ?? 0;
  const by = arrivesBy(settings);
  const href = `/products/${p.slug}`;
  const line = { slug: p.slug, sku: v.sku, name: p.name, label: v.label, price: v.price, mrp: v.mrp, image: p.images[0] };
  const saved = Boolean(user?.wishlist?.includes(p.slug));

  async function saveForLater() {
    if (!user) return;
    try {
      if (!saved) await update({ wishlist: [...(user.wishlist ?? []), p.slug] });
      if (item) remove(item.sku);
      toast.success(`${p.name} saved for later.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function share() {
    const url = window.location.origin + href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied.");
      }
    } catch {}
  }

  const price = (
    <>
      <p className="flex flex-wrap items-center gap-2 sm:justify-end">
        {off > 0 && <span className="rounded-md bg-[#cc0c39] px-1.5 py-1 text-sm font-semibold leading-none text-white">-{off}%</span>}
        <span className="text-xl font-bold tracking-tight">{formatPrice(v.price)}</span>
      </p>
      {off > 0 && (
        <p className="mt-1 text-xs text-muted">
          M.R.P.: <span className="line-through">{formatPrice(v.mrp)}</span>
          <span className="ml-1.5 font-medium text-[#0b6b2e]">Save {formatPrice((v.mrp - v.price) * qty)}</span>
        </p>
      )}
    </>
  );

  return (
    <li className="flex gap-4 py-6 md:gap-6">
      <Link href={href} className="relative h-28 w-28 shrink-0 self-start overflow-hidden rounded-2xl bg-bone sm:h-40 sm:w-40 md:h-44 md:w-44">
        <Image src={p.images[0]} unoptimized={isUploaded(p.images[0])} alt={p.name} fill sizes="176px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="sm:flex sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <Link href={href} className="line-clamp-2 text-base font-medium leading-snug hover:text-brand hover:underline md:text-lg">
              {p.name}
              {p.tagline && <span> | {p.tagline}</span>}
            </Link>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {off >= 20 && <DealTag tone="deal" icon="flame">Great deal</DealTag>}
              {p.isBestseller && <DealTag tone="best" icon="trophy">Best seller</DealTag>}
              {p.isCombo && <DealTag tone="combo" icon="gift">Combo</DealTag>}
              {inStock && v.stock <= FEW_LEFT && <DealTag tone="low" icon="clock">Only {v.stock} left</DealTag>}
            </div>
            <div className="mt-2 sm:hidden">{price}</div>
            <p className={`mt-2 text-sm font-medium ${inStock ? "text-[#007600]" : "text-[#b12704]"}`}>{inStock ? "In stock" : "Out of stock"}</p>
            {inStock && (
              <p className="mt-1 flex items-start gap-1.5 text-sm">
                <Icon name="truck" className="mt-0.5 h-4 w-4 shrink-0 text-[#0a7ea4]" />
                <span>
                  {v.price * qty >= freeAbove ? <b className="text-[#0a7ea4]">FREE delivery</b> : "Delivery"}
                  {by && (
                    <>
                      {" "}
                      usually by <b>{by}</b>
                    </>
                  )}
                  {v.price * qty < freeAbove && <span className="text-muted"> · free above {formatPrice(freeAbove)}</span>}
                </span>
              </p>
            )}
            <p className="mt-1 text-sm">
              <span className="text-muted">Size:</span> {v.label}
              {note && <span className="text-muted"> · {note}</span>}
            </p>
          </div>
          <div className="hidden shrink-0 text-right sm:block">{price}</div>
        </div>
        {coupon && inStock && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[#0b5a22]">
            <DealTag tone="coupon" icon="tag">{coupon.code}</DealTag>
            {coupon.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
          {item ? (
            <>
              <QuantityStepper value={item.quantity} onChange={(q) => setQuantity(item.sku, q)} small />
              <button type="button" onClick={() => {
                  remove(item.sku);
                  toast.info(`${p.name} removed from your cart.`);
                }} className="text-[#0a6780] hover:underline">
                Delete
              </button>
              {user && (
                <button type="button" onClick={saveForLater} className="text-[#0a6780] hover:underline">
                  Save for later
                </button>
              )}
            </>
          ) : (
            <>
              <button type="button" disabled={!inStock} onClick={() => add(line)} className="rounded-full bg-[#f4c430] px-5 py-2 font-medium text-[#1d1d1f] transition enabled:hover:bg-[#e6b41f] disabled:opacity-40">
                Add to cart
              </button>
              {inStock && (
                <button type="button" onClick={() => buyNow(line)} className="rounded-full bg-brand px-5 py-2 font-medium text-white transition hover:opacity-90">
                  Buy now
                </button>
              )}
              {onRemove && (
                <button type="button" onClick={onRemove} className="text-[#0a6780] hover:underline">
                  Remove
                </button>
              )}
              {user && !onRemove && !saved && (
                <button type="button" onClick={saveForLater} className="text-[#0a6780] hover:underline">
                  Save for later
                </button>
              )}
            </>
          )}
          <button type="button" onClick={share} className="text-[#0a6780] hover:underline">
            Share
          </button>
        </div>
      </div>
    </li>
  );
}
