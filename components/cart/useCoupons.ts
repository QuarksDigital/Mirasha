"use client";

import { useEffect, useState } from "react";
import type { Coupon } from "@/components/product/ProductRow";
import { getJSON } from "@/lib/client-api";

/** Coupons shoppers may see; null while loading. */
export function useCoupons() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  useEffect(() => {
    getJSON<{ coupons: Coupon[] }>("/coupons")
      .then((r) => setCoupons(r.coupons))
      .catch(() => setCoupons([]));
  }, []);
  return coupons;
}
