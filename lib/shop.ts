import type { Category, Product } from "./types";

/** Is this product shown in this category? Used by the shop page, the category pages and their descriptions for search engines. */
export const inCategory = (p: Product, slug: string) => p.category === slug || Boolean(p.collections?.includes(slug)) || (slug === "combos" && Boolean(p.isCombo));

export const categoryPath = (slug: string) => `/shop/${encodeURIComponent(slug)}`;

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/** One or two sentences about a category, made from what is in it. */
export function categoryIntro(c: Category, products: Product[]) {
  const lead = c.description?.trim().replace(/\.$/, "");
  const names = products.slice(0, 3).map((p) => p.name);
  return [lead && `${lead}.`, names.length > 0 && `Shop ${products.length > 3 ? `${names.join(", ")} and more` : list(names)} from Mirasha, delivered across India.`].filter(Boolean).join(" ");
}
