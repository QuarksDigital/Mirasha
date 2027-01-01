"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth, type Address } from "@/components/providers/AuthProvider";
import AddressForm from "@/components/account/AddressForm";
import { postJSON } from "@/lib/client-api";
import { chooseDelivery, useDelivery, useSaveDelivery } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { FINAL_SALE } from "@/lib/policies";
import { trackCheckout } from "@/lib/track";
import type { CartItem } from "@/lib/types";
import { useQuote } from "./useQuote";
import CouponPicker from "./CouponPicker";
import OrderSummary from "./OrderSummary";
import Notice from "@/components/ui/Notice";

/** The last payment page we opened, so a shopper who leaves it can go back. */
export const LAST_CHECKOUT_KEY = "mirasha-last-checkout";
const RESUME_FOR_MS = 24 * 60 * 60 * 1000;

export function readLastCheckout(): { url: string; at: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_CHECKOUT_KEY) ?? "null");
    return v && typeof v.url === "string" && Date.now() - v.at < RESUME_FOR_MS ? v : null;
  } catch {
    return null;
  }
}

/**
 * Checkout when the store runs on Shopify: the address and coupon are chosen here, and the shopper
 * pays on Shopify's secure payment page (UPI/cards/COD). The order and the payment then show up in
 * the Shopify admin, and in our admin panel through the order webhook.
 */
export default function ShopifyCheckout({ items, onDone }: { items: CartItem[]; onDone: () => void }) {
  const { user } = useAuth();
  const deliverTo = useSaveDelivery();
  const [code, setCode] = useState("");
  const { quote, error, couponError, couponUnknown } = useQuote(items, code);
  const addresses = user?.addresses ?? [];
  const delivery = useDelivery(); // the same choice as in the navbar
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const addressId = delivery?.id;

  async function saveAddress(a: Address) {
    await deliverTo(a);
    setAdding(false);
  }

  async function goToPayment() {
    setBusy(true);
    setSubmitError(null);
    try {
      const { checkoutUrl } = await postJSON<{ checkoutUrl: string }>("/checkout/shopify", {
        items: items.map(({ slug, sku, quantity }) => ({ slug, sku, quantity })),
        couponCode: code && (!couponError || couponUnknown) ? code : undefined,
        addressId,
      });
      try {
        localStorage.setItem(LAST_CHECKOUT_KEY, JSON.stringify({ url: checkoutUrl, at: Date.now() }));
      } catch {}
      trackCheckout(items);
      // The payment page now holds these items; empty ours so they aren't bought twice.
      onDone();
      window.location.assign(checkoutUrl);
    } catch (err) {
      setSubmitError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div className="space-y-12">
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">Deliver to</h2>
          {addresses.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery address">
              {addresses.map((a) => (
                <label key={a.id} className={`flex cursor-pointer gap-3 rounded-2xl border bg-white p-4 text-sm ${a.id === addressId ? "border-brand ring-1 ring-brand" : "border-line hover:border-muted"}`}>
                  <input type="radio" name="address" checked={a.id === addressId} onChange={() => a.id && chooseDelivery({ addressId: a.id })} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]" />
                  <span>
                    <span className="font-medium">{a.name || user?.name}</span>
                    {a.label && <span className="ml-2 rounded-full bg-bone px-2 py-0.5 text-xs">{a.label}</span>}
                    <span className="mt-1 block text-muted">{[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {adding || addresses.length === 0 ? (
            <div className="mt-6 rounded-[28px] border border-line/70 bg-white p-5 md:p-7">
              <AddressForm address={delivery && !delivery.id ? delivery : undefined} name={user?.name} phone={user?.phone} onSave={saveAddress} onCancel={addresses.length ? () => setAdding(false) : undefined} />
            </div>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className="mt-4 text-sm font-medium text-brand hover:underline">
              + Add a new address
            </button>
          )}
        </section>
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">Your order</h2>
          <ul className="mt-6 divide-y divide-line/70 rounded-[28px] border border-line/70 bg-white">
            {items.map((i) => (
              <li key={i.sku} className="flex items-center justify-between gap-4 px-5 py-4">
                <span>
                  <span className="font-medium">{i.name}</span> <span className="text-sm text-muted">({i.label})</span>
                  <span className="block text-sm text-muted">Qty {i.quantity}</span>
                </span>
                <span className="font-medium">{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted">
            Next, you&apos;ll confirm your address and pay on our secure payment page. Your order and receipt will appear in <span className="text-ink">My account</span> once it&apos;s placed.
          </p>
        </section>
      </div>
      <OrderSummary quote={quote} error={error}>
        <CouponPicker items={items} value={code} onChange={setCode} applied={Boolean(quote?.coupon)} message={couponUnknown ? null : couponError} />
        {couponUnknown && <Notice tone="info" className="mt-2">We&apos;ll check this code on the payment page.</Notice>}
        <p className="mt-3 text-xs text-muted">Final delivery charges are confirmed on the payment page.</p>
        {submitError && (
          <Notice className="mt-4">{submitError}</Notice>
        )}
        <p className="mt-4 text-xs text-muted">
          {FINAL_SALE}{" "}
          <Link href="/policies/returns" className="text-brand hover:underline">
            Read more ›
          </Link>
        </p>
        <button type="button" onClick={goToPayment} disabled={busy || !quote} className="btn btn-brand mt-4 w-full">
          {busy ? "Opening secure payment…" : "Continue to secure payment"}
        </button>
      </OrderSummary>
    </div>
  );
}
