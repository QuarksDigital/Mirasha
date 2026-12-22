"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Expand } from "@/components/ui/Motion";
import { deleteJSON } from "@/lib/client-api";
import { ask, toast } from "@/lib/feedback";
import { useMyReviews } from "@/lib/my-reviews";
import type { Product, Review } from "@/lib/types";
import ReviewForm from "./ReviewForm";
import ReviewPhotos from "./ReviewPhotos";
import Stars from "./Stars";

const PAGE = 6;
const SORTS = {
  newest: { label: "Newest first", by: (a: Review, b: Review) => b.at.localeCompare(a.at) },
  high: { label: "Highest rated", by: (a: Review, b: Review) => b.rating - a.rating || b.at.localeCompare(a.at) },
  low: { label: "Lowest rated", by: (a: Review, b: Review) => a.rating - b.rating || b.at.localeCompare(a.at) },
  photos: { label: "With photos first", by: (a: Review, b: Review) => Number(b.images.length > 0) - Number(a.images.length > 0) || b.at.localeCompare(a.at) },
};

/** Every review of the product, written by people who bought it. Admins can remove one right here. */
export default function Reviews({ product, reviews }: { product: Product; reviews: Review[] }) {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const [mine, setMine] = useMyReviews();
  const [writing, setWriting] = useState(false);
  const [only, setOnly] = useState(0);
  const [sort, setSort] = useState<keyof typeof SORTS>("newest");
  const [show, setShow] = useState(PAGE);
  const [removed, setRemoved] = useState<string[]>([]);

  const own = mine?.reviews.find((r) => r.slug === product.slug && !removed.includes(r._id));
  // the page is cached for a few minutes; their own review is always the latest one
  const all = [...(own && !own.hidden ? [own as Review] : []), ...reviews.filter((r) => r._id !== own?._id)].filter((r) => !removed.includes(r._id));
  const average = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  const list = all.filter((r) => !only || r.rating === only).sort(SORTS[sort].by);
  const canWrite = Boolean(mine?.bought.includes(product.slug));

  async function remove(r: Review) {
    if (!(await ask({ title: "Delete this review?", text: `${r.name}'s review and its photos are deleted for good. To only hide it, use Product reviews in the admin panel.`, yes: "Delete", danger: true }))) return;
    try {
      await deleteJSON(`/admin/reviews/${r._id}`);
      setRemoved((x) => [...x, r._id]);
      toast.success("Review deleted.");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <section id="reviews" className="container-x mt-20 scroll-mt-40">
      <h2 className="headline text-3xl md:text-5xl">Customer reviews.</h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
        <div>
          {all.length > 0 && (
            <>
              <p className="flex items-center gap-3">
                <span className="text-4xl font-semibold tracking-tight">{average.toFixed(1)}</span>
                <span>
                  <Stars n={average} className="text-xl" />
                  <span className="block text-sm text-muted">
                    {all.length.toLocaleString("en-IN")} {all.length === 1 ? "review" : "reviews"}
                  </span>
                </span>
              </p>
              <ul className="mt-5 space-y-1">
                {[5, 4, 3, 2, 1].map((n) => {
                  const share = Math.round((all.filter((r) => r.rating === n).length / all.length) * 100);
                  return (
                    <li key={n}>
                      <button type="button" aria-pressed={only === n} disabled={!share} onClick={() => { setOnly(only === n ? 0 : n); setShow(PAGE); }} className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-sm enabled:hover:bg-bone disabled:opacity-60 ${only === n ? "bg-bone font-semibold" : ""}`}>
                        <span className="w-12 text-left">{n} star</span>
                        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-line/70">
                          <span className="block h-full rounded-full bg-[#e08a00]" style={{ width: `${share}%` }} />
                        </span>
                        <span className="w-10 text-right text-muted">{share}%</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <div className={all.length ? "mt-6 border-t border-line/70 pt-6" : ""}>
            {canWrite ? (
              !writing && (
                <button type="button" onClick={() => setWriting(true)} className="btn btn-ghost !h-11 w-full">
                  {own ? "Edit your review" : "Write a review"}
                </button>
              )
            ) : (
              <p className="text-sm text-muted">
                Only customers who bought this product can review it.{" "}
                {!user && (
                  <Link href={`/login?next=${encodeURIComponent(`/products/${product.slug}#reviews`)}`} className="font-medium text-brand hover:underline">
                    Bought it? Sign in ›
                  </Link>
                )}
              </p>
            )}
            {own?.hidden && <p className="mt-3 text-sm text-muted">Your review isn&apos;t shown at the moment. Please contact us if you have a question about it.</p>}
          </div>
        </div>

        <div className="min-w-0">
          <Expand show={writing} className="mb-6">
            <ReviewForm
              slug={product.slug}
              name={product.name}
              review={own}
              onCancel={() => setWriting(false)}
              onSaved={(r) => {
                setMine(r);
                setWriting(false);
              }}
            />
          </Expand>
          {all.length === 0 && !writing && <p className="text-muted">No reviews yet.</p>}
          {all.length > 1 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-muted">
                {only ? `${list.length} with ${only} star${only > 1 ? "s" : ""}` : `${list.length} reviews`}
                {only > 0 && (
                  <button type="button" onClick={() => setOnly(0)} className="ml-3 font-medium text-brand hover:underline">
                    Show all
                  </button>
                )}
              </p>
              <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} aria-label="Sort reviews" className="field !h-10 !w-auto">
                {Object.entries(SORTS).map(([k, s]) => (
                  <option key={k} value={k}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <ul className="divide-y divide-line/70">
            {list.slice(0, show).map((r) => (
              <li key={r._id} className="py-6 first:pt-0">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand" aria-hidden>
                    {r.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-medium">{r.name}</span>
                  <span className="rounded-full bg-[#e7f6ea] px-2.5 py-0.5 text-xs font-medium text-[#0b5a22]">Verified buyer</span>
                  {r._id === own?._id && <span className="text-xs text-muted">Your review</span>}
                </p>
                <p className="mt-3 flex flex-wrap items-center gap-x-3">
                  <Stars n={r.rating} />
                  {r.title && <span className="font-semibold">{r.title}</span>}
                </p>
                <p className="mt-1 text-sm text-muted">{new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p>
                {r.text && <p className="mt-3 whitespace-pre-line break-words leading-relaxed">{r.text}</p>}
                <ReviewPhotos images={r.images} by={r.name} />
                {isAdmin && (
                  <button type="button" onClick={() => remove(r)} className="mt-4 text-sm font-medium text-red-700 hover:underline">
                    Delete review
                  </button>
                )}
              </li>
            ))}
          </ul>
          {list.length > show && (
            <button type="button" onClick={() => setShow(show + 12)} className="btn btn-ghost mt-4 !h-11">
              Show more reviews ({list.length - show})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
