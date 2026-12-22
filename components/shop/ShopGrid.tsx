"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductCard from "@/components/product/ProductCard";
import { findProducts, productIndex, toSearchProduct } from "@/lib/search";
import type { Category, Product } from "@/lib/types";
import { useTypingPause } from "@/lib/debounce";

const SORTS: Record<string, { label: string; by: (a: Product, b: Product) => number }> = {
  featured: { label: "Featured", by: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.reviewCount - a.reviewCount },
  low: { label: "Price: low to high", by: (a, b) => a.variants[0].price - b.variants[0].price },
  high: { label: "Price: high to low", by: (a, b) => b.variants[0].price - a.variants[0].price },
  name: { label: "Name: A to Z", by: (a, b) => a.name.localeCompare(b.name) },
};

/** Follows ?category= and ?q= in the address. Kept apart so the products themselves never wait for the URL. */
function FromUrl({ onChange }: { onChange: (slug: string, q: string) => void }) {
  const params = useSearchParams();
  const slug = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  useEffect(() => onChange(slug, q), [slug, q, onChange]);
  return null;
}

export default function ShopGrid({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [q, setQ] = useState("");
  const [wanted, setWanted] = useState("");
  const [sort, setSort] = useState("featured");
  const [inStock, setInStock] = useState(false);
  const category = categories.some((c) => c.slug === wanted) ? wanted : "";
  const follow = useCallback((slug: string, text: string) => {
    setWanted(slug);
    setQ(text);
  }, []);

  const choose = (slug: string) => {
    setWanted(slug);
    window.history.replaceState(null, "", slug ? `/shop?category=${encodeURIComponent(slug)}` : "/shop");
  };

  const small = useMemo(() => products.map(toSearchProduct), [products]);
  const index = useMemo(() => productIndex(small), [small]);
  const { settled, waiting, now } = useTypingPause(q);
  const visible = useMemo(() => {
    const found = settled.trim() ? findProducts(index, small, settled) : null;
    const rank = found && new Map(found.map((slug, i) => [slug, i]));
    return products
      .filter((p) => !category || p.category === category || p.collections?.includes(category) || (category === "combos" && p.isCombo))
      .filter((p) => !inStock || p.variants.some((v) => v.stock > 0))
      .filter((p) => !rank || rank.has(p.slug))
      .sort(rank && sort === "featured" ? (a, b) => rank.get(a.slug)! - rank.get(b.slug)! : SORTS[sort].by); // a search puts the best match first
  }, [products, settled, category, sort, inStock, small, index]);

  return (
    <div className="container-x pb-32">
      <Suspense>
        <FromUrl onChange={follow} />
      </Suspense>
      <div className="border-b border-line/60 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && now()} placeholder="Try “better sleep” or “hair fall”" aria-label="Search products" type="search" className="field !h-11 !rounded-full !pl-10" />
          </div>
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
              In stock
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products" className="field !h-11 !w-auto !rounded-full text-sm">
              {Object.entries(SORTS).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Categories">
          {[{ slug: "", name: "All" }, ...categories].map((c) => (
            <button key={c.slug} type="button" aria-pressed={category === c.slug} onClick={() => choose(c.slug)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors ${category === c.slug ? "bg-brand text-white" : "bg-bone hover:bg-brand-soft"}`}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <p className="pt-6 text-sm text-muted" role="status">
        {waiting ? "Searching…" : `${visible.length} ${visible.length === 1 ? "product" : "products"}`}
      </p>
      {visible.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-xl text-muted">{settled ? `No products match “${settled}”.` : "Nothing here right now."}</p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setInStock(false);
              choose("");
            }}
            className="btn btn-ghost mt-6"
          >
            Show all products
          </button>
        </div>
      ) : (
        <div className="product-grid pt-6 xl:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
