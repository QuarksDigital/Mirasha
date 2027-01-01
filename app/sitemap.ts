import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { POLICIES } from "@/lib/policies";
import { getCategories, getPosts, getProducts } from "@/lib/api";
import { abs, photosOf } from "@/lib/seo";
import { categoryPath } from "@/lib/shop";

/** Made from the live products, so a new product is in here as soon as it is saved. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, posts, categories] = await Promise.all([getProducts(), getPosts(), getCategories()]);
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly", priority });
  const xml = (url: string) => url.replace(/&/g, "&amp;"); // image addresses are written as they are
  return [
    page("/", 1),
    page("/shop", 0.9),
    ...categories.map((c) => page(categoryPath(c.slug), 0.8)),
    page("/offers", 0.8),
    page("/blog", 0.7),
    page("/about", 0.6),
    page("/faq", 0.5),
    page("/contact", 0.4),
    ...POLICIES.map((p) => page(`/policies/${p.slug}`, 0.3)),
    ...products.map((p) => ({ ...page(`/products/${p.slug}`, 0.9), ...(p.updatedAt && { lastModified: p.updatedAt }), images: photosOf(p).map(xml) })),
    ...posts.map((p) => ({ ...page(`/blog/${p.slug}`, 0.6), lastModified: p.updatedAt && p.updatedAt > p.publishedAt ? p.updatedAt : p.publishedAt, images: [xml(abs(p.cover))] })),
  ];
}
