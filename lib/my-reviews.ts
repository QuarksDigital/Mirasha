"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { getJSON } from "./client-api";
import type { Review } from "./types";

export type MyReview = Review & { slug: string; hidden: boolean };
export type Mine = { reviews: MyReview[]; bought: string[] };

/** The signed-in customer's own reviews and what they may review. Null while loading or signed out. */
export function useMyReviews(): [Mine | null, (r: MyReview) => void] {
  const { user } = useAuth();
  const id = user?._id;
  const [mine, setMine] = useState<(Mine & { of: string }) | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    // a backend one version behind leaves some of these out; the page must still open
    getJSON<{ reviews?: Partial<MyReview>[]; bought?: string[] }>("/account/reviews")
      .then((r) => alive && setMine({ reviews: (r.reviews ?? []).map((x) => ({ ...x, images: x.images ?? [] }) as MyReview), bought: r.bought ?? [], of: id }))
      .catch(() => alive && setMine({ reviews: [], bought: [], of: id }));
    return () => {
      alive = false;
    };
  }, [id]);
  const save = (r: MyReview) => setMine((m) => m && { ...m, reviews: [r, ...m.reviews.filter((x) => x.slug !== r.slug)] });
  return [mine && mine.of === id ? mine : null, save];
}
