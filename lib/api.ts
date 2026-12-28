import { createHmac } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import type { Category, Offer, Post, Product, Review, SiteSettings, Testimonial, Video } from "./types";
import { API_URL } from "./config";
import catalogue from "./catalogue.json";
import content from "./content.json";

/** Every cached API read carries this tag; an admin save expires it (app/actions.ts). */
export const CMS_TAG = "cms";

type Result<T> = { ok: true; data: T } | { ok: false };

/** Tells the API that this is the website building its pages, so visitors' limits don't apply (backend/src/limits.js). */
function fromSite(): Record<string, string> {
  const secret = process.env.ADMIN_PATH?.trim();
  return secret ? { "x-mirasha-site": createHmac("sha256", secret).update("website").digest("hex") } : {};
}

async function get<T>(path: string): Promise<Result<T>> {
  try {
    const res = await fetch(`${API_URL}/api${path}`, { headers: fromSite() });
    if (!res.ok) return { ok: false };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    console.warn(`[api] ${path} unreachable - using the bundled fallback (is the backend running on ${API_URL}?)`);
    return { ok: false };
  }
}

// When the API can't be reached (no backend deployed yet, or it's down) pages fall back to
// bundled copies of the default catalogue and content (lib/catalogue.json, lib/content.json),
// kept in sync with `npm run sync:catalogue`. Fallback results stay cacheable so pages prerender.
const fallback = catalogue as unknown as { products: Product[]; categories: Omit<Category, "count">[] };
const fallbackContent = content as unknown as {
  settings: SiteSettings;
  offers: Offer[];
  testimonials: Testimonial[];
  videos: Video[];
  posts: Post[];
};

function fallbackProducts({ category, bestseller, featured, combos, home, limit }: Record<string, string>) {
  let items = fallback.products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!bestseller || p.isBestseller) &&
      (!home || p.isBestseller) &&
      (!featured || p.isFeatured) &&
      (combos === undefined || String(Boolean(p.isCombo)) === combos)
  );
  items = [...items].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.reviewCount - a.reviewCount);
  return limit ? items.slice(0, Number(limit)) : items;
}

const BLANK: Partial<Product> = {
  tagline: "", brand: "Mirasha", category: "", form: "", description: "", benefits: [], keyIngredients: [], doshas: [], dosage: "", howToUse: "",
  precautions: [], tags: [], certifications: [], shelfLife: "", storage: "", manufacturer: "", countryOfOrigin: "India", ayushLicense: "",
  gstRate: 18, currency: "INR", rating: 0, reviewCount: 0, isFeatured: false, isBestseller: false, faq: [],
};

/** Products added in the admin panel or in Shopify can lack fields; a page must never break on that. */
function complete(p: Product): Product {
  const given = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== null && v !== undefined));
  return { ...BLANK, ...given, images: p.images?.length ? p.images : ["/brand/no-photo.svg"] } as Product;
}

export async function getProducts(params: Record<string, string> = {}): Promise<Product[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const qs = new URLSearchParams(params).toString();
  const res = await get<{ products: Product[] }>(`/products${qs ? `?${qs}` : ""}`);
  return res.ok ? res.data.products.map(complete) : fallbackProducts(params);
}

export async function getProduct(slug: string): Promise<{ product: Product; related: Product[] } | null> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(slug)}`);
  if (res.ok) return { product: complete(res.data.product), related: res.data.related.map(complete) };
  const product = fallback.products.find((p) => p.slug === slug);
  if (!product) return null;
  const related = fallbackProducts({ category: product.category }).filter((p) => p.slug !== slug).slice(0, 4);
  return { product, related };
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("hours");
  const res = await get<{ categories: Category[] }>("/categories");
  if (res.ok) return res.data.categories;
  return fallback.categories.map((c) => ({ ...c, count: fallback.products.filter((p) => p.category === c.slug).length }));
}

/** Public customer reviews of one product, newest first. */
export async function getReviews(slug: string): Promise<Review[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ reviews: Review[] }>(`/products/${encodeURIComponent(slug)}/reviews`);
  return res.ok ? res.data.reviews.map((r) => ({ ...r, images: r.images ?? [] })) : [];
}

export type PolicyKey = "privacy" | "refund" | "shipping" | "terms";

/** Policies written in the store's admin; a missing one uses the website's own text. */
export async function getPolicies(): Promise<Partial<Record<PolicyKey, { title: string; body: string } | null>>> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("hours");
  const res = await get<{ policies: Partial<Record<PolicyKey, { title: string; body: string } | null>> }>("/policies");
  return res.ok ? res.data.policies : {};
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ settings: SiteSettings }>("/settings");
  return res.ok ? res.data.settings : fallbackContent.settings;
}

export async function getOffers(): Promise<Offer[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ offers: Offer[] }>("/offers");
  return res.ok ? res.data.offers : fallbackContent.offers;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ testimonials: Testimonial[] }>("/testimonials");
  return res.ok ? res.data.testimonials : fallbackContent.testimonials;
}

export async function getVideos(): Promise<Video[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ videos: Video[] }>("/videos");
  return res.ok ? res.data.videos : fallbackContent.videos;
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ posts: Post[] }>("/posts");
  return res.ok ? res.data.posts : fallbackContent.posts.map((p) => ({ ...p, sections: undefined }));
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ post: Post }>(`/posts/${encodeURIComponent(slug)}`);
  if (res.ok) return res.data.post;
  return fallbackContent.posts.find((p) => p.slug === slug) ?? null;
}

/** Inline-edited site text: { "home.stats.0.value": "2.4 lakh+", ... } overrides of the defaults in the components. */
export async function getPageContent(): Promise<Record<string, unknown>> {
  "use cache";
  cacheTag(CMS_TAG);
  cacheLife("minutes");
  const res = await get<{ content: Record<string, unknown> }>("/page-content");
  return res.ok ? res.data.content : {};
}

/** Whether the API is reachable (shown in the admin bar). */
export async function apiHealth(): Promise<{ ok: boolean; store?: string }> {
  try {
    const res = await fetch(`${API_URL}/api/health`, { headers: fromSite(), cache: "no-store", signal: AbortSignal.timeout(3000) });
    return res.ok ? await res.json() : { ok: false };
  } catch {
    return { ok: false };
  }
}
