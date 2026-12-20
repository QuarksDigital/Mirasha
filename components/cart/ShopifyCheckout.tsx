"use client";

import { useState } from "react";
import { useCart } from "@/components/providers/CartProvider";
import { postJSON } from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import { useQuote } from "./useQuote";
import OrderSummary from "./OrderSummary";

/** The last Shopify checkout we opened, so a shopper who leaves the payment page can go back to it. */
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
 * Checkout when the store runs on Shopify: we hand the cart to Shopify and the shopper pays on
 * Shopify's secure checkout page (address, delivery, UPI/cards/COD). The order and the payment
 * then show up in the Shopify admin, and in our admin panel through the order webhook.
 */
export default function ShopifyCheckout() {
  const { items, clear } = useCart();
  const { quote, error } = useQuote(items, "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function goToPayment() {
    setBusy(true);
    setSubmitError(null);
    try {
      const { checkoutUrl } = await postJSON<{ checkoutUrl: string }>("/checkout/shopify", {
        items: items.map(({ slug, sku, quantity }) => ({ slug, sku, quantity })),
        couponCode: code.trim() || undefined,
      });
      try {
        localStorage.setItem(LAST_CHECKOUT_KEY, JSON.stringify({ url: checkoutUrl, at: Date.now() }));
      } catch {}
      // The Shopify cart now holds these items; empty ours so it isn't bought twice.
      clear();
      window.location.assign(checkoutUrl);
    } catch (err) {
      setSubmitError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div>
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
          You&apos;ll enter your delivery address and pay on our secure Shopify checkout page. Your order and receipt
          will appear in <span className="text-ink">My orders</span> once it&apos;s placed.
        </p>
      </div>
      <OrderSummary quote={quote} error={error}>
        <div className="mt-6 border-t border-line pt-5">
          <label htmlFor="discount" className="text-sm text-muted">
            Discount code
          </label>
          <input id="discount" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="WELCOME10" className="field mt-2 !h-11 uppercase" />
          <p className="mt-2 text-xs text-muted">Discounts and final delivery charges are confirmed on the payment page.</p>
        </div>
        {submitError && <p className="mt-4 rounded-2xl bg-white p-3 text-sm text-red-700">{submitError}</p>}
        <button type="button" onClick={goToPayment} disabled={busy || items.length === 0} className="btn btn-brand mt-6 w-full">
          {busy ? "Opening secure payment…" : "Continue to secure payment"}
        </button>
      </OrderSummary>
    </div>
  );
}
