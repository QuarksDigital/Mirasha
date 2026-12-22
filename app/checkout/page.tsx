import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutForm from "@/components/cart/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x pb-32 pt-8 md:pt-10">
        <h1 className="headline text-5xl md:text-6xl">Checkout.</h1>
        <Suspense fallback={<p className="mt-10 text-muted">Loading…</p>}>
          <CheckoutForm />
        </Suspense>
      </div>
    </div>
  );
}
