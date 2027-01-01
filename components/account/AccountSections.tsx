"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { AccountUser } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { useCoupons } from "@/components/cart/useCoupons";
import DealTag from "@/components/product/DealTag";
import ProductRow from "@/components/product/ProductRow";
import Icon, { type IconName } from "@/components/ui/Icon";
import { discount, formatPrice } from "@/lib/format";
import { orderDate, REQUEST_LABEL, REQUEST_STATUS, STATUS_LABEL, STEPS, type CustomerOrder } from "@/lib/orders";
import type { Product, SiteSettings } from "@/lib/types";
import { isUploaded } from "@/lib/upload";
import type { Tab } from "./AccountView";
import Notice from "@/components/ui/Notice";
import ReviewForm from "@/components/product/ReviewForm";
import ReviewPhotos from "@/components/product/ReviewPhotos";
import Stars from "@/components/product/Stars";
import { Expand } from "@/components/ui/Motion";
import { useMyReviews, type MyReview } from "@/lib/my-reviews";

const card = "rounded-[28px] bg-bone p-6";
const Skeleton = () => <div className="h-40 animate-pulse rounded-[28px] bg-bone" />;

const ACTIVE = ["paid", "processing", "shipped"];

function Shelf({ icon, title, more, children }: { icon: IconName; title: string; more?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-line/70 bg-white px-5 pt-5 md:px-7">
      <div className="flex items-center justify-between gap-4 border-b border-line/70 pb-4">
        <h2 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          <Icon name={icon} className="h-6 w-6 opacity-75" />
          {title}
        </h2>
        <span className="shrink-0 text-sm text-[#0a6780]">{more}</span>
      </div>
      {children}
    </section>
  );
}

/** One order on its way: what is in it, where it is, and the way to its page. */
function OrderCard({ order: o }: { order: CustomerOrder }) {
  const [first, ...others] = o.items;
  const reached = STEPS.findIndex((s) => s.id === o.status);
  const parcel = o.shipments.at(-1);
  const pieces = o.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <Link href={`/account/orders/${o._id}`} className="group flex h-full flex-col rounded-[24px] border border-line/70 bg-white p-5 transition-shadow hover:shadow-[0_10px_34px_rgba(0,0,0,0.08)] md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line/70 pb-4">
        <p className="text-sm">
          <span className="font-semibold">Order {o.orderNumber}</span>
          <span className="text-muted"> · {orderDate(o.createdAt)}</span>
        </p>
        <DealTag tone="free" icon="truck">{STATUS_LABEL[o.status] ?? o.status}</DealTag>
      </div>

      <div className="flex flex-1 gap-4 py-5 md:gap-5">
        <span className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-bone md:h-28 md:w-28">
          {first?.image ? <Image src={first.image} unoptimized={isUploaded(first.image)} alt="" fill sizes="112px" className="object-cover" /> : <Icon name="box" className="h-8 w-8 opacity-50" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold leading-snug tracking-tight">{first?.name}</p>
          <p className="mt-1 text-sm text-muted">{[first?.label, first && `Qty ${first.quantity}`].filter(Boolean).join(" · ")}</p>
          {others.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              {others.slice(0, 3).map(
                (i, n) =>
                  i.image && (
                    <span key={n} className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-bone">
                      <Image src={i.image} unoptimized={isUploaded(i.image)} alt={i.name} fill sizes="40px" className="object-cover" />
                    </span>
                  )
              )}
              <span className="text-sm text-muted">
                + {others.length} more {others.length === 1 ? "product" : "products"}
              </span>
            </div>
          )}
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-semibold">{formatPrice(o.total)}</span>
          <span className="block text-xs text-muted">
            {pieces} {pieces === 1 ? "item" : "items"}
          </span>
        </p>
      </div>

      {parcel?.number && <p className="-mt-1 mb-5 break-words text-sm text-muted">{[parcel.company, `Tracking number ${parcel.number}`].filter(Boolean).join(" · ")}</p>}
      <div className="grid grid-cols-4 gap-1.5" role="img" aria-label={`Progress: ${STEPS[reached]?.label ?? ""}`}>
        {STEPS.map((s, i) => (
          <span key={s.id}>
            <span className={`block h-1.5 rounded-full ${i <= reached ? "bg-[#0a7ea4]" : "bg-line"}`} />
            <span className={`mt-1.5 block text-[11px] leading-tight sm:text-xs ${i <= reached ? "font-medium text-[#075e7a]" : "text-muted"}`}>{s.label}</span>
          </span>
        ))}
      </div>
      <span className="mt-5 text-sm font-semibold text-[#075e7a] group-hover:underline">Track order ›</span>
    </Link>
  );
}

const CARDS = 4;

/** Next to the menu: the orders on their way, and the best coupon. */
export function Overview({ orders, failed, go }: { orders: CustomerOrder[] | null; failed: string | null; go: (t: Tab) => void }) {
  const best = useCoupons()?.[0];
  const coming = (orders ?? []).filter((o) => ACTIVE.includes(o.status));
  return (
    <div className="space-y-6">
      {failed ? (
        <Notice>{failed}</Notice>
      ) : !orders ? (
        <Skeleton />
      ) : coming.length > 0 ? (
        <section aria-label="Orders on the way">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">On the way</h2>
            <button type="button" onClick={() => go("orders")} className="shrink-0 text-sm text-[#0a6780] hover:underline">
              {coming.length > CARDS ? `All ${coming.length} orders on the way ›` : "All orders ›"}
            </button>
          </div>
          <ul className={`grid gap-4 md:gap-5 ${coming.length > 1 ? "xl:grid-cols-2" : ""}`}>
            {coming.slice(0, CARDS).map((o) => (
              <li key={o._id} className="min-w-0 xl:last:odd:col-span-full">
                <OrderCard order={o} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="flex flex-wrap items-center gap-5 rounded-[24px] border border-line/70 bg-white p-6 md:p-8">
          <Icon name="box" className="h-10 w-10 shrink-0 opacity-50" />
          <div className="min-w-0 flex-1 basis-52">
            <h2 className="text-lg font-semibold tracking-tight">No orders on the way</h2>
            <p className="mt-1 text-sm text-muted">When you order something, you can follow it here.</p>
          </div>
          <Link href="/shop" className="btn btn-brand !h-11">
            Start shopping
          </Link>
        </section>
      )}

      {best && (
        <button type="button" onClick={() => go("coupons")} className="flex w-full flex-wrap items-center gap-3 rounded-[24px] border border-dashed border-[#3a9a52] bg-[#effaf0] p-5 text-left md:px-7">
          <DealTag tone="coupon" icon="tag">{best.code}</DealTag>
          <span className="min-w-0 flex-1 basis-52 font-medium text-[#0b5a22]">{best.description}</span>
          <span className="text-sm font-semibold text-[#0b5a22]">All coupons ›</span>
        </button>
      )}
    </div>
  );
}

/** Below the menu, across the whole page: the cart, things to buy again and deals. */
export function OverviewMore({ user, orders, products, settings }: { user: AccountUser; orders: CustomerOrder[] | null; products: Product[]; settings: SiteSettings }) {
  const cart = useCart();
  const inCart = cart.items.flatMap((item) => {
    const product = products.find((p) => p.slug === item.slug);
    return product ? [{ item, product }] : [];
  });
  const cartSlugs = new Set(inCart.map((x) => x.item.slug));
  const boughtAt = new Map((orders ?? []).filter((o) => !["pending_payment", "cancelled", "refunded"].includes(o.status)).flatMap((o) => o.items.map((i) => [i.slug, o.createdAt] as const)).reverse());
  const again = products.filter((p) => boughtAt.has(p.slug) && !cartSlugs.has(p.slug)).slice(0, 3);
  // things they saved come first, then the biggest discounts
  const off = (p: Product) => discount(p.variants[0]?.price ?? 0, p.variants[0]?.mrp ?? 0);
  const liked = (p: Product) => Number(user.wishlist?.includes(p.slug) ?? false);
  const deals = products
    .filter((p) => off(p) > 0 && p.variants[0].stock > 0 && !cartSlugs.has(p.slug) && !again.includes(p))
    .sort((a, b) => liked(b) - liked(a) || off(b) - off(a))
    .slice(0, 5);
  const best = useCoupons()?.[0];

  if (!inCart.length && !again.length && !deals.length) return null;

  return (
    <div className="mt-6 space-y-6 lg:mt-10">
      {inCart.length > 0 && (
        <Shelf icon="cart" title="In your cart" more={<Link href="/cart" className="hover:underline">Open cart ›</Link>}>
          <ul className="divide-y divide-line/70">
            {inCart.map(({ item, product }) => (
              <ProductRow key={item.sku} product={product} item={item} settings={settings} coupon={best} />
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line/70 py-5">
            <p className="text-lg">
              Subtotal ({cart.count} {cart.count === 1 ? "item" : "items"}): <b>{formatPrice(inCart.reduce((n, { item, product }) => n + (product.variants.find((v) => v.sku === item.sku)?.price ?? item.price) * item.quantity, 0))}</b>
            </p>
            <Link href="/checkout" className="btn !h-11 bg-[#f4c430] text-[#1d1d1f] hover:bg-[#e6b41f]">
              Proceed to buy
            </Link>
          </div>
        </Shelf>
      )}

      {again.length > 0 && (
        <Shelf icon="back" title="Buy it again">
          <ul className="divide-y divide-line/70">
            {again.map((p) => (
              <ProductRow key={p.slug} product={p} settings={settings} note={`Bought ${orderDate(boughtAt.get(p.slug)!)}`} />
            ))}
          </ul>
        </Shelf>
      )}

      {deals.length > 0 && (
        <Shelf icon="flame" title="Deals for you" more={<Link href="/shop" className="hover:underline">See all ›</Link>}>
          <ul className="divide-y divide-line/70">
            {deals.map((p) => (
              <ProductRow key={p.slug} product={p} settings={settings} />
            ))}
          </ul>
        </Shelf>
      )}
    </div>
  );
}

/** Every report and question the customer has sent, newest first. */
export function Requests({ orders, failed }: { orders: CustomerOrder[] | null; failed: string | null }) {
  if (failed) return <Notice>{failed}</Notice>;
  if (!orders) return <Skeleton />;
  const list = orders.flatMap((o) => o.requests.map((r) => ({ ...r, order: o }))).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="space-y-4">
      {!list.length && <p className={card}>No requests yet.</p>}
      {list.map((r) => (
        <div key={r.id} className={`${card} text-sm`}>
          <div className="flex flex-wrap justify-between gap-3">
            <p className="text-base font-semibold">
              {REQUEST_LABEL[r.type]} · {r.order.orderNumber}
            </p>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium">{REQUEST_STATUS[r.status] ?? r.status}</span>
          </div>
          <p className="mt-2 text-muted">{[orderDate(r.at), r.reason, r.message].filter(Boolean).join(" · ")}</p>
          {r.reply && <p className="mt-3 rounded-xl bg-white p-3">Mirasha: {r.reply}</p>}
          <Link href={`/account/orders/${r.order._id}`} className="mt-3 inline-block text-brand hover:underline">
            View order ›
          </Link>
        </div>
      ))}
      <p className="text-sm text-muted">
        If an item arrived damaged or wrong, open the order and tell us there.{" "}
        <Link href="/policies/returns" className="text-brand hover:underline">
          Returns &amp; exchanges policy ›
        </Link>
      </p>
    </div>
  );
}

export function MyReviews({ orders, products }: { orders: CustomerOrder[] | null; products: Product[] }) {
  const [mine, saveMine] = useMyReviews();
  const [writing, setWriting] = useState<string | null>(null);
  if (!mine) return <Skeleton />;
  const name = (slug: string) => products.find((p) => p.slug === slug)?.name ?? orders?.flatMap((o) => o.items).find((i) => i.slug === slug)?.name ?? slug;
  const form = (slug: string, review?: MyReview) => (
    <Expand show={writing === slug} className="mt-4">
      <ReviewForm
        slug={slug}
        name={name(slug)}
        review={review}
        onCancel={() => setWriting(null)}
        onSaved={(r) => {
          saveMine(r);
          setWriting(null);
        }}
      />
    </Expand>
  );
  const waiting = mine.bought.filter((slug) => products.some((p) => p.slug === slug) && !mine.reviews.some((r) => r.slug === slug));
  return (
    <div className="space-y-4">
      {waiting.map((slug) => (
        <div key={slug} className="rounded-[28px] border border-line p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              How is your <span className="font-semibold">{name(slug)}</span>?
            </p>
            {writing !== slug && (
              <button type="button" onClick={() => setWriting(slug)} className="btn btn-ghost !h-10">
                Write a review
              </button>
            )}
          </div>
          {form(slug)}
        </div>
      ))}
      {mine.reviews.map((r) => (
        <div key={r.slug} className="rounded-[28px] border border-line p-6 text-sm">
          <div className="flex flex-wrap justify-between gap-3">
            <p className="text-base font-semibold">
              <Link href={`/products/${r.slug}#reviews`} className="hover:underline">
                {name(r.slug)}
              </Link>{" "}
              <Stars n={r.rating} />
            </p>
            {r.hidden && <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-medium">Not shown on the website</span>}
          </div>
          {r.title && <p className="mt-2 font-medium">{r.title}</p>}
          {r.text && <p className="mt-1 whitespace-pre-line break-words text-muted">{r.text}</p>}
          <ReviewPhotos images={r.images} by="you" />
          {writing !== r.slug && (
            <button type="button" onClick={() => setWriting(r.slug)} className="mt-3 font-medium text-brand hover:underline">
              Edit
            </button>
          )}
          {form(r.slug, r)}
        </div>
      ))}
      {!mine.reviews.length && !waiting.length && <p className={card}>No reviews yet. You can review a product once you&apos;ve bought it.</p>}
    </div>
  );
}

export function Help({ settings }: { settings: SiteSettings }) {
  const links = [
    { href: "/contact", label: "Contact us" },
    { href: "/faq", label: "Frequently asked questions" },
    { href: "/policies/shipping", label: "Shipping & delivery" },
    { href: "/policies/returns", label: "Returns & exchanges" },
    { href: "/policies/privacy", label: "Privacy policy" },
    { href: "/policies/terms", label: "Terms of use" },
  ];
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className={card}>
        <h2 className="font-semibold">Talk to us</h2>
        <div className="mt-3 flex flex-col items-start gap-2 text-sm">
          {settings.whatsappNumber && (
            <a href={`https://wa.me/${settings.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
              WhatsApp ›
            </a>
          )}
          {settings.supportPhone && (
            <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="text-brand hover:underline">
              Call {settings.supportPhone}
            </a>
          )}
          {settings.supportEmail && (
            <a href={`mailto:${settings.supportEmail}`} className="break-all text-brand hover:underline">
              {settings.supportEmail}
            </a>
          )}
          {settings.supportHours && <p className="text-muted">{settings.supportHours}</p>}
        </div>
      </section>
      <section className={card}>
        <h2 className="font-semibold">Good to know</h2>
        <div className="mt-3 flex flex-col items-start gap-2 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-brand hover:underline">
              {l.label} ›
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
