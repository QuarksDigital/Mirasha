"use client";

import { useEffect, useState } from "react";
import ReviewPhotos from "@/components/product/ReviewPhotos";
import Stars from "@/components/product/Stars";
import Notice from "@/components/ui/Notice";
import { deleteJSON, getJSON, patchJSON } from "@/lib/client-api";
import { ask, toast } from "@/lib/feedback";

interface Item {
  _id: string;
  slug: string;
  product: string;
  name: string;
  rating: number;
  title?: string;
  text: string;
  images?: string[];
  status: string;
  at: string;
}

/** Reviews written by customers. They show on the product page at once; here they can be hidden or deleted. */
export default function ProductReviews() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [q, setQ] = useState("");
  const [stars, setStars] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const load = () =>
    getJSON<{ items: Item[] }>("/admin/reviews")
      .then((r) => setItems(r.items))
      .catch((e) => setError((e as Error).message));
  useEffect(() => {
    load();
  }, []);

  const run = (job: Promise<unknown>, done: string) => job.then(load).then(() => toast.success(done), (e) => toast.error((e as Error).message));
  const list = (items ?? []).filter((r) => (!stars || r.rating === stars) && [r.product, r.name, r.title, r.text].some((s) => s?.toLowerCase().includes(q.trim().toLowerCase())));

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Only customers who bought the product can review it, and reviews show on the product page straight away. Hide takes one off the website and you can show it again; Delete removes it and its photos for good.</p>
      <div className="flex flex-wrap gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product, name or text" aria-label="Search reviews" className="field !h-11 min-w-0 flex-1" />
        <select value={stars} onChange={(e) => setStars(Number(e.target.value))} aria-label="Filter by stars" className="field !h-11 !w-auto">
          <option value={0}>All stars</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n > 1 ? "s" : ""}
            </option>
          ))}
        </select>
      </div>
      {error && <Notice>{error}</Notice>}
      {items && !list.length && <p className="text-muted">{items.length ? "No reviews match." : "No reviews yet."}</p>}
      {list.map((r) => (
        <div key={r._id} className={`rounded-2xl border border-line/70 bg-white p-5 text-sm ${r.status === "hidden" ? "opacity-70" : ""}`}>
          <div className="flex flex-wrap justify-between gap-3">
            <p>
              <a href={`/products/${r.slug}#reviews`} target="_blank" rel="noreferrer" className="font-semibold hover:underline">
                {r.product}
              </a>{" "}
              <Stars n={r.rating} />
            </p>
            <span className={`rounded-full px-3 py-1 text-xs ${r.status === "hidden" ? "bg-gold-soft" : "bg-[#e7f6ea] text-[#0b5a22]"}`}>{r.status === "hidden" ? "Hidden" : "On the website"}</span>
          </div>
          {r.title && <p className="mt-2 font-medium">{r.title}</p>}
          {r.text && <p className="mt-1 whitespace-pre-line break-words">{r.text}</p>}
          <ReviewPhotos images={r.images ?? []} by={r.name} />
          <p className="mt-2 text-xs text-muted">
            {r.name} · {new Date(r.at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
          </p>
          <div className="mt-3 flex gap-5">
            {r.status === "hidden" ? (
              <button type="button" onClick={() => run(patchJSON(`/admin/reviews/${r._id}`, { status: "approved" }), "Review is on the website again.")} className="font-medium text-brand hover:underline">
                Show again
              </button>
            ) : (
              <button type="button" onClick={() => run(patchJSON(`/admin/reviews/${r._id}`, { status: "hidden" }), "Review hidden.")} className="font-medium text-brand hover:underline">
                Hide
              </button>
            )}
            <button
              type="button"
              onClick={async () => (await ask({ title: "Delete this review?", text: `${r.name}'s review of ${r.product} and its photos are deleted for good.`, yes: "Delete", danger: true })) && run(deleteJSON(`/admin/reviews/${r._id}`), "Review deleted.")}
              className="text-red-700 hover:underline"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
