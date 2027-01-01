"use client";

import Notice from "@/components/ui/Notice";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearBuyNow, readBuyNow, useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { getJSON, postJSON } from "@/lib/client-api";
import { chooseDelivery, useDelivery } from "@/lib/delivery";
import { STATES } from "@/lib/states";
import { FINAL_SALE } from "@/lib/policies";
import type { CartItem } from "@/lib/types";
import Field from "@/components/ui/Field";
import CouponPicker from "./CouponPicker";
import { useQuote } from "./useQuote";
import OrderSummary from "./OrderSummary";
import ShopifyCheckout, { readLastCheckout } from "./ShopifyCheckout";

export default function CheckoutForm() {
  const cart = useCart();
  // "Buy now" checks out one item and leaves the cart alone
  const buying = useSearchParams().get("buy") === "1";
  const [single, setSingle] = useState<CartItem[] | null>(null);
  const items = buying ? (single ?? []) : cart.items;
  const ready = buying ? single !== null : cart.ready;
  const clear = buying ? clearBuyNow : cart.clear;
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const [coupon, setCoupon] = useState("");
  const { quote, error, couponError } = useQuote(items, coupon);
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const delivery = useDelivery(); // what they picked in the navbar
  const address = delivery ?? user?.addresses?.find((a) => a.isDefault) ?? user?.addresses?.[0];
  // "shopify" when the backend has a Shopify store connected, else our own checkout
  const [provider, setProvider] = useState<"shopify" | "internal" | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getJSON<{ provider: "shopify" | "internal" }>("/checkout/config")
      .then((r) => alive && setProvider(r.provider))
      .catch(() => alive && setProvider("internal"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from localStorage after mount
    setResumeUrl(readLastCheckout()?.url ?? null);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!buying) return;
    const item = readBuyNow();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from sessionStorage after mount
    setSingle(item ? [item] : []);
  }, [buying]);

  // Buying needs an account: send signed-out shoppers to sign in, then straight back here.
  useEffect(() => {
    if (!loading && !user && !orderNumber) router.replace(`/login?next=${encodeURIComponent(buying ? "/checkout?buy=1" : "/checkout")}&reason=checkout`);
  }, [loading, user, orderNumber, router, buying]);

  if (orderNumber) {
    return (
      <div className="mt-12 max-w-xl">
        <p className="eyebrow">Order received</p>
        <p className="mt-3 text-3xl font-semibold tracking-tight">{orderNumber}</p>
        <p className="mt-4 leading-relaxed text-muted">
          Your order is saved as pending payment. The payment gateway (Razorpay) will be connected here in the next phase.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link href="/shop" className="btn btn-brand">
            Continue shopping
          </Link>
          {user && (
            <Link href="/account" className="link text-[17px]">
              View your orders ›
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (loading || !user || !provider || !ready) {
    return <p className="mt-10 text-muted">{!loading && !user ? "Taking you to sign in…" : "Loading…"}</p>;
  }

  if (items.length === 0) {
    return (
      <div className="mt-10">
        <p className="text-xl text-muted">{buying ? "There is nothing to buy here any more." : "Your cart is empty."}</p>
        {resumeUrl && (
          <p className="mt-4 text-muted">
            Didn&apos;t finish paying?{" "}
            <a href={resumeUrl} className="link">
              Go back to your payment page ›
            </a>
          </p>
        )}
        <Link href="/shop" className="btn btn-brand mt-8">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (provider === "shopify") return <ShopifyCheckout items={items} onDone={clear} />;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { order, addressId } = await postJSON<{ order: { orderNumber: string }; addressId: string | null }>("/orders", {
        items: items.map(({ slug, sku, quantity }) => ({ slug, sku, quantity })),
        couponCode: quote?.coupon?.code,
        customer: { name: v("name"), email: v("email"), phone: v("phone") },
        shippingAddress: { line1: v("line1"), line2: v("line2"), city: v("city"), state: v("state"), pincode: v("pincode") },
      });
      clear();
      setOrderNumber(order.orderNumber);
      if (addressId) chooseDelivery({ addressId });
      void refresh(); // the address is on their account now
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-12 grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div className="space-y-14">
        {!user && (
          <p className="rounded-2xl bg-bone p-4 text-sm text-muted">
            <Link href="/login?next=/checkout" className="link">
              Sign in
            </Link>{" "}
            to track this order and check out faster next time.
          </p>
        )}
        <Fieldset title="Contact information">
          <Field name="name" label="Full name" autoComplete="name" required wide defaultValue={user?.name} key={`n-${user?._id}`} />
          <Field name="email" label="Email" type="email" autoComplete="email" required defaultValue={user?.email} key={`e-${user?._id}`} />
          <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile" required defaultValue={user?.phone} key={`p-${user?._id}`} />
        </Fieldset>
        <Fieldset title="Delivery address">
          <Field name="line1" label="House no., building, street" autoComplete="address-line1" required wide defaultValue={address?.line1} key={`l1-${user?._id}`} />
          <Field name="line2" label="Area, landmark (optional)" autoComplete="address-line2" wide defaultValue={address?.line2} key={`l2-${user?._id}`} />
          <Field name="city" label="City" autoComplete="address-level2" required defaultValue={address?.city} key={`c-${user?._id}`} />
          <label className="flex flex-col gap-2">
            <span className="text-sm text-muted">State</span>
            <select name="state" required defaultValue={address?.state ?? ""} key={`s-${user?._id}`} className="field">
              <option value="" disabled>
                Select state
              </option>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <Field name="pincode" label="PIN code" inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" required defaultValue={address?.pincode} key={`pc-${user?._id}`} />
        </Fieldset>
        <Fieldset title="Payment">
          <p className="rounded-2xl bg-bone p-5 text-sm leading-relaxed text-muted sm:col-span-2">
            UPI, cards, netbanking and cash on delivery will appear here once Razorpay is integrated. Placing the order
            now saves it as “pending payment”.
          </p>
        </Fieldset>
      </div>
      <OrderSummary quote={quote} error={error}>
        <CouponPicker items={items} value={coupon} onChange={setCoupon} applied={Boolean(quote?.coupon)} message={couponError} />
        {submitError && <Notice className="mt-4">{submitError}</Notice>}
        <p className="mt-4 text-xs text-muted">{FINAL_SALE}</p>
        <button type="submit" disabled={submitting || !quote} className="btn btn-brand mt-4 w-full">
          {submitting ? "Placing order…" : "Place order"}
        </button>
      </OrderSummary>
    </form>
  );
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-6 text-2xl font-semibold tracking-tight">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
