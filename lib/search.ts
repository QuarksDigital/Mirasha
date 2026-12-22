import { buildIndex, priceLimit, search, type SearchIndex } from "./semantic";
import type { Post, Product } from "./types";

/** What the search box needs to know about a product; small enough to send to every visitor who searches. */
export type SearchProduct = Pick<Product, "slug" | "name" | "tagline" | "form" | "tags" | "benefits" | "description" | "category" | "isCombo" | "isBestseller" | "sanskritName"> & {
  image: string;
  price: number;
  mrp: number;
  inStock: boolean;
  ingredients: string[];
  inside: string[];
};
export type SearchPost = Pick<Post, "slug" | "title" | "excerpt" | "category"> & { headings: string[] };

export function toSearchProduct(p: Product): SearchProduct {
  const { slug, name, tagline, form, tags, benefits, description, category, isCombo, isBestseller, sanskritName } = p;
  const v = p.variants[0];
  return {
    slug, name, tagline, form, tags, benefits, category, isCombo, isBestseller, sanskritName,
    description: description.slice(0, 400),
    image: p.images[0],
    price: v?.price ?? 0,
    mrp: v?.mrp ?? 0,
    inStock: p.variants.some((x) => x.stock > 0),
    ingredients: p.keyIngredients.map((i) => i.name),
    inside: (p.components ?? []).map((c) => c.name),
  };
}

export const toSearchPost = (p: Post): SearchPost => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, headings: (p.sections ?? []).map((s) => s.heading) });

export const productIndex = (products: SearchProduct[]): SearchIndex =>
  buildIndex(
    products.map((p) => ({
      key: p.slug,
      fields: [
        [[p.name, p.sanskritName].join(" "), 5],
        [[p.tagline, p.tags.join(" "), p.form, p.category].join(" "), 3.5],
        [[p.ingredients.join(" "), p.inside.join(" "), p.isCombo ? "combo" : ""].join(" "), 3],
        [p.benefits.join(" "), 2],
        [p.description, 1],
      ],
    }))
  );

export const postIndex = (posts: SearchPost[]): SearchIndex =>
  buildIndex(posts.map((p) => ({ key: p.slug, fields: [[p.title, 5], [p.category, 3], [p.excerpt, 2], [p.headings.join(" "), 2]] })));

/** Slugs of the matching products, best first; understands "under 500". */
export function findProducts(index: SearchIndex, products: { slug: string; price: number }[], query: string): string[] {
  const { text, max } = priceLimit(query);
  const cheap = new Set(products.filter((p) => max === null || p.price <= max).map((p) => p.slug));
  if (max !== null && !text.trim()) return [...cheap];
  return search(index, text).map((r) => r.key).filter((s) => cheap.has(s));
}
