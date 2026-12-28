"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ProductCard from "@/components/product/ProductCard";
import { findProducts, productIndex, toSearchProduct } from "@/lib/search";
import { categoryPath, inCategory } from "@/lib/shop";
import type { Category, Product } from "@/lib/types";
import { useTypingPause } from "@/lib/debounce";

const SORTS: Record<string, { label: string; by: (a: Product, b: Product) => number }> = {
  featured: { label: "Featured", by: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.reviewCount - a.reviewCount },
  low: { label: "Price: low to high", by: (a, b) => a.variants[0].price - b.variants[0].price },
  high: { label: "Price: high to low", by: (a, b) => b.variants[0].price - a.variants[0].price },
  name: { label: "Name: A to Z", by: (a, b) => a.name.localeCompare(b.name) },
};

/** Follows ?q=, ?sort= and ?stock= in the address. Kept apart so the products themselves never wait for the URL. */
function FromUrl({ onChange }: { onChange: (q: string, sort: string, stock: boolean) => void }) {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "";
  const stock = params.get("stock") === "1";
  useEffect(() => onChange(q, sort, stock), [q, sort, stock, onChange]);
  return null;
}

/** `category` is set on a category's own page (/shop/<category>). */
export default function ShopGrid({ products, categories, category = "" }: { products: Product[]; categories: Category[]; category?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("featured");
  const [inStock, setInStock] = useState(false);
  const follow = useCallback((text: string, by: string, stock: boolean) => {
    setQ(text);
    setSort(Object.hasOwn(SORTS, by) ? by : "featured");
    setInStock(stock);
  }, []);

  /** Another category's page, with the search, sorting and stock filter kept. */
  const pageOf = (slug: string) => {
    const keep = new URLSearchParams({ ...(q.trim() && { q: q.trim() }), ...(sort !== "featured" && { sort }), ...(inStock && { stock: "1" }) }).toString();
    return `${slug ? categoryPath(slug) : "/shop"}${keep ? `?${keep}` : ""}`;
  };

  const small = useMemo(() => products.map(toSearchProduct), [products]);
  const index = useMemo(() => productIndex(small), [small]);
  const { settled, waiting, now } = useTypingPause(q);
  const visible = useMemo(() => {
    const found = settled.trim() ? findProducts(index, small, settled) : null;
    const rank = found && new Map(found.map((slug, i) => [slug, i]));
    return products
      .filter((p) => !category || inCategory(p, category))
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
        <nav className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" aria-label="Categories">
          {[{ slug: "", name: "All" }, ...categories].map((c) => (
            <Link key={c.slug} href={pageOf(c.slug)} scroll={false} aria-current={category === c.slug ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors ${category === c.slug ? "bg-brand text-white" : "bg-bone hover:bg-brand-soft"}`}>
              {c.name}
            </Link>
          ))}
        </nav>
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
              router.push("/shop", { scroll: false });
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
