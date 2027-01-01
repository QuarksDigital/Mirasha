"use client";

import { useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { discount, formatPrice } from "@/lib/format";
import { findProducts, postIndex, productIndex, type SearchPost, type SearchProduct } from "@/lib/search";
import { search } from "@/lib/semantic";
import { trackSearch } from "@/lib/track";
import { isUploaded } from "@/lib/upload";
import { Pop, Presence } from "@/components/ui/Motion";
import { useTypingPause } from "@/lib/debounce";

type Data = { products: SearchProduct[]; posts: SearchPost[] };
type Row = { href: string; text?: string; product?: SearchProduct; post?: SearchPost };
const IDEAS = ["Better sleep", "Hair fall", "Energy for the gym", "Glowing skin", "Digestion", "Gifts under 2000"];

let loading: Promise<Data> | null = null;
/** The search list is fetched once, when somebody first touches the search. */
const load = () => (loading ??= fetch("/search-index").then((r) => (r.ok ? r.json() : Promise.reject())).catch((e) => ((loading = null), Promise.reject(e))));

/** Navbar search. Finds products and articles by meaning ("can't sleep", "neend", "gumies"), as you type. */
export default function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [at, setAt] = useState(-1);
  const index = useMemo(() => data && { products: productIndex(data.products), posts: postIndex(data.posts) }, [data]);

  const typed = q.trim();
  const { settled, waiting } = useTypingPause(typed); // suggestions wait for a pause in typing; Enter does not
  const rows = useMemo<Row[]>(() => {
    if (!typed) return IDEAS.map((text) => ({ text, href: `/shop?q=${encodeURIComponent(text)}` }));
    if (!data || !index || waiting) return [];
    const products = findProducts(index.products, data.products, settled).slice(0, 6).flatMap((s) => data.products.find((p) => p.slug === s) ?? []);
    const posts = search(index.posts, settled).slice(0, 2).flatMap((r) => data.posts.find((p) => p.slug === r.key) ?? []);
    return [...products.map((product) => ({ product, href: `/products/${product.slug}` })), ...posts.map((post) => ({ post, href: `/blog/${post.slug}` }))];
  }, [typed, settled, waiting, data, index]);

  const go = (href: string, text?: string) => {
    if (text) {
      setQ(text);
      trackSearch(text);
    } else if (typed && !href.startsWith("/shop")) trackSearch(typed); // a suggestion was chosen
    setOpen(false);
    setAt(-1);
    input.current?.blur();
    // already on the shop page: only the search in the address changes, so it is instant
    if (href.startsWith("/shop") && window.location.pathname === "/shop") window.history.pushState(null, "", href);
    else router.push(href);
  };

  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (at >= 0 && rows[at]) go(rows[at].href, rows[at].text);
        else {
          if (typed) trackSearch(typed);
          go(typed ? `/shop?q=${encodeURIComponent(typed)}` : "/shop");
        }
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <div data-origin="search" className="flex h-[34px] overflow-hidden rounded-lg bg-white text-ink ring-1 ring-black/15 focus-within:ring-2 focus-within:ring-[#c9a45c]">
        <input
          ref={input}
          value={q}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={200}
          placeholder="Search products"
          aria-label="Search products"
          role="combobox"
          aria-expanded={open}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
          onFocus={() => {
            setOpen(true);
            load().then(setData).catch(() => {});
          }}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setAt(-1);
            load().then(setData).catch(() => {});
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") return setOpen(false);
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            setOpen(true);
            if (rows.length) setAt((n) => (e.key === "ArrowDown" ? (n + 1) % rows.length : n <= 0 ? rows.length - 1 : n - 1));
          }}
          className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none md:text-[13px] placeholder:text-[#6b6b6b]"
        />
        <button type="submit" aria-label="Search" className="flex w-10 shrink-0 items-center justify-center bg-[#e9b949] text-[#1d1d1f] transition-colors hover:bg-[#dba62e]">
          <Icon name="search" className="h-4 w-4" />
        </button>
      </div>

      <Presence>
        {open && (
        // pointer down must not take the focus away before the click lands
        <Pop from="[data-origin=search]" id={id} role="listbox" aria-label="Suggestions" data-lenis-prevent onMouseDown={(e) => e.preventDefault()} className="absolute inset-x-0 top-full z-10 mt-2 md:left-auto md:w-[420px] max-h-[70svh] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-2 text-ink shadow-2xl">
          {!typed && <p className="px-3 py-2 text-xs font-medium text-muted">What are you looking for?</p>}
          {rows.map((r, i) => (
            <div key={r.href} id={`${id}-${i}`} role="option" aria-selected={at === i} onMouseEnter={() => setAt(i)} onClick={() => go(r.href, r.text)} data-cursor="hand" className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${at === i ? "bg-bone" : ""}`}>
              {r.product ? (
                <>
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bone">
                    <Image src={r.product.image} unoptimized={isUploaded(r.product.image)} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.product.name}</span>
                    <span className="block truncate text-xs text-muted">{r.product.tagline}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm font-semibold">
                    {formatPrice(r.product.price)}
                    {discount(r.product.price, r.product.mrp) > 0 && <span className="block text-xs font-medium text-[#cc0c39]">-{discount(r.product.price, r.product.mrp)}%</span>}
                  </span>
                </>
              ) : (
                <>
                  <Icon name={r.post ? "book" : "search"} className="h-4 w-4 shrink-0 text-muted" />
                  <span className="min-w-0 truncate text-sm">{r.post ? r.post.title : r.text}</span>
                  {r.post && <span className="ml-auto shrink-0 text-xs text-muted">Article</span>}
                </>
              )}
            </div>
          ))}
          {typed && data && !waiting && rows.length === 0 && <p className="px-3 py-4 text-sm text-muted">Nothing matches “{typed}”. Try a need, like sleep, hair or energy.</p>}
          {typed && (!data || waiting) && (
            <p className="flex items-center gap-2.5 px-3 py-4 text-sm text-muted">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden />
              Searching…
            </p>
          )}
          {typed && rows.some((r) => r.product) && (
            <button type="submit" onClick={() => setAt(-1)} className="mt-1 w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-brand hover:bg-bone">
              See all results for “{typed}” ›
            </button>
          )}
        </Pop>
        )}
      </Presence>
    </form>
  );
}
