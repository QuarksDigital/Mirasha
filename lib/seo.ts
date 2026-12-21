import type { Metadata } from "next";
import { SITE_URL } from "./config";
import type { Post, Product } from "./types";

/** Absolute URL on the live domain, e.g. abs("/shop") -> https://www.mirasha.in/shop */
export const abs = (path: string) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`);

const DEFAULT_IMAGE = "/products/shilajit-resin.jpg";

/**
 * Canonical URL + Open Graph/Twitter cards for one page. Every indexable page calls this so
 * search engines and link previews always point at its own www.mirasha.in address (never the
 * home page, the bare domain or the vercel.app address).
 */
export function pageMeta({ path, title, description, image, type = "website" }: { path: string; title: string; description: string; image?: string; type?: "website" | "article" }): Metadata {
  const images = [abs(image || DEFAULT_IMAGE)];
  return {
    title,
    description,
    alternates: { canonical: abs(path) },
    openGraph: { type, siteName: "Mirasha", locale: "en_IN", url: abs(path), title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Embeds structured data (JSON-LD) for Google. `<` is escaped so content can't close the tag. */
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "Mirasha", url: SITE_URL, logo: abs("/brand/mirasha-logo.png") },
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: "Mirasha", url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` }, inLanguage: "en-IN" },
    ],
  };
}

export function productLd(p: Product) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map(abs),
    sku: p.variants[0]?.sku,
    brand: { "@type": "Brand", name: p.brand || "Mirasha" },
    url: abs(`/products/${p.slug}`),
    ...(p.reviewCount > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } }),
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: v.label,
      price: v.price,
      priceCurrency: p.currency || "INR",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: abs(`/products/${p.slug}`),
      seller: { "@id": `${SITE_URL}/#org` },
    })),
  };
}

export function articleLd(post: Post) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: [abs(post.cover)],
    datePublished: post.publishedAt,
    author: { "@type": "Organization", name: "Mirasha" },
    publisher: { "@id": `${SITE_URL}/#org` },
    mainEntityOfPage: abs(`/blog/${post.slug}`),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}
