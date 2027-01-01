"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { Product } from "@/lib/types";
import { setTracking, trackPage, trackProduct } from "@/lib/track";
import { useAuth } from "./AuthProvider";

/** Counts every page a visitor opens, see lib/track.ts. */
export default function Analytics({ googleId }: { googleId?: string }) {
  const pathname = usePathname();
  const { loading, isAdmin } = useAuth();
  useEffect(() => {
    if (loading) return;
    setTracking(!isAdmin, googleId);
    trackPage(pathname);
  }, [pathname, loading, isAdmin, googleId]);
  return null;
}

/** A product page was opened (for Google Analytics; our own report counts the page itself). */
export function ProductSeen({ product }: { product: Pick<Product, "slug" | "name" | "variants"> }) {
  const { loading } = useAuth();
  const { slug, name } = product;
  const { label, price } = product.variants[0];
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => trackProduct({ slug, name, label, price }), 0); // after the page itself
    return () => clearTimeout(t);
  }, [loading, slug, name, label, price]);
  return null;
}
