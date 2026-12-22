"use client";

import { useEffect, useState } from "react";
import { getJSON, patchJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";

interface Item {
  _id: string;
  product: string;
  name: string;
  rating: number;
  title?: string;
  text: string;
  status: "waiting" | "approved" | "hidden";
  at: string;
}
const LABEL = { waiting: "Waiting for you", approved: "On the website", hidden: "Hidden" };

/** Reviews written by customers. Nothing shows on the website until it's approved here. */
export default function ProductReviews() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () =>
    getJSON<{ items: Item[] }>("/admin/reviews")
      .then((r) => setItems(r.items))
      .catch((e) => setError((e as Error).message));
  useEffect(() => {
    load();
  }, []);

  const decide = (id: string, status: "approved" | "hidden") =>
    patchJSON(`/admin/reviews/${id}`, { status })
      .then(load)
      .catch((e) => setError((e as Error).message));

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Written by customers who bought the product. The stars on a product page are the average of the approved ones.</p>
      {error && <Notice>{error}</Notice>}
      {items?.length === 0 && <p className="text-muted">No reviews yet.</p>}
      {[...(items ?? [])]
        .sort((a, b) => Number(b.status === "waiting") - Number(a.status === "waiting"))
        .map((r) => (
          <div key={r._id} className="rounded-2xl border border-line/70 bg-white p-5 text-sm">
            <div className="flex flex-wrap justify-between gap-3">
              <p>
                <span className="font-semibold">{r.product}</span> <span className="text-gold">{"★".repeat(r.rating)}</span>
              </p>
              <span className={`rounded-full px-3 py-1 text-xs ${r.status === "waiting" ? "bg-gold-soft" : "bg-bone"}`}>{LABEL[r.status]}</span>
            </div>
            {r.title && <p className="mt-2 font-medium">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line">{r.text}</p>
            <p className="mt-2 text-xs text-muted">
              {r.name} · {new Date(r.at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
            </p>
            <div className="mt-3 flex gap-4">
              {r.status !== "approved" && (
                <button type="button" onClick={() => decide(r._id, "approved")} className="font-medium text-brand hover:underline">
                  Approve
                </button>
              )}
              {r.status !== "hidden" && (
                <button type="button" onClick={() => decide(r._id, "hidden")} className="text-red-700 hover:underline">
                  Hide
                </button>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}
