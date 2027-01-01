import type { Metadata } from "next";
import { SITE_URL } from "./config";
import { known, productDescription } from "./product-seo";
import type { Post, Product, Review, SiteSettings } from "./types";

/** Absolute URL on the live domain, e.g. abs("/shop") -> https://www.mirasha.in/shop */
export const abs = (path: string) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`);

const DEFAULT_IMAGE = "/products/white/shilajit-resin.jpg";
const NO_PHOTO = "/brand/no-photo.svg";
const ORG = `${SITE_URL}/#org`;
const SITE = `${SITE_URL}/#site`;

/** The photos of a product that can be shown outside the website. */
export const photosOf = (p: Product) => p.images.filter((i) => i !== NO_PHOTO).map(abs);

/**
 * Canonical URL + Open Graph/Twitter cards for one page. Every indexable page calls this so
 * search engines and link previews always point at its own www.mirasha.in address (never the
 * home page, the bare domain or the vercel.app address).
 */
export function pageMeta({ path, title, description, image, type = "website" }: { path: string; title: string; description: string; image?: string; type?: "website" | "article" }): Metadata {
  const images = [abs(image && image !== NO_PHOTO ? image : DEFAULT_IMAGE)];
  return {
    // the layout adds " - Mirasha" unless the name is already there
    title: /mirasha/i.test(title) ? { absolute: title } : title,
    description,
    alternates: { canonical: abs(path) },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: { type, siteName: "Mirasha", locale: "en_IN", url: abs(path), title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Embeds structured data (JSON-LD) for search engines and AI assistants. `<` is escaped so content can't close the tag. */
export function jsonLd(...data: object[]) {
  const graph = data.length === 1 ? { "@context": "https://schema.org", ...data[0] } : { "@context": "https://schema.org", "@graph": data };
  return { __html: JSON.stringify(graph).replace(/</g, "\\u003c") };
}

/** "2-5 working days" -> { min: 2, max: 5 }; hours are rounded up to days. null when there is no number. */
function days(note?: string) {
  const m = /(\d+)(?:\s*(?:-|to)\s*(\d+))?\s*(?:working\s+|business\s+)?(day|hour)/i.exec(note ?? "");
  if (!m) return null;
  const n = (v: string) => (/hour/i.test(m[3]) ? Math.ceil(Number(v) / 24) : Number(v));
  return { min: m[2] ? n(m[1]) : 0, max: n(m[2] ?? m[1]) };
}

const RETURNS = { "@type": "MerchantReturnPolicy", applicableCountry: "IN", returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted", merchantReturnLink: abs("/policies/returns") };

function shipping(price: number, s: SiteSettings) {
  if (s.shippingFee === undefined) return null;
  const pack = days(s.dispatchNote);
  const travel = days(s.deliveryNote);
  const time = (d: { min: number; max: number }) => ({ "@type": "QuantitativeValue", minValue: d.min, maxValue: d.max, unitCode: "DAY" });
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: price >= (s.freeShippingAbove ?? Infinity) ? 0 : s.shippingFee, currency: "INR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    ...(pack && travel && { deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: time(pack), transitTime: time(travel) } }),
  };
}

/** "Started in 2026 by ...", with what the shop has given; empty when nothing is known. */
export function startedLine(s: SiteSettings) {
  const year = known(s.foundedYear);
  const name = known(s.founderName);
  if (year) return `Started in ${year}${name ? ` by ${name}` : ""}.`;
  return name ? `Founded by ${name}.` : "";
}

/** Who Mirasha is: the shop, its contact details and its website with the search. */
export function organizationLd(s: SiteSettings) {
  return [
    {
      "@type": "OnlineStore",
      "@id": ORG,
      name: "Mirasha",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: abs("/brand/mirasha-logo.png") },
      image: abs(DEFAULT_IMAGE),
      slogan: "The Art of Inner Harmony",
      description: "Mirasha is an Ayurvedic and modern wellness brand from India.",
      knowsAbout: ["Ayurveda", "Shilajit", "Dietary supplements", "Collagen", "Magnesium", "Vitamin B12", "Apple cider vinegar", "Moringa", "Rosemary oil", "Sea buckthorn"],
      areaServed: { "@type": "Country", name: "India" },
      ...(known(s.businessName) && { legalName: s.businessName }),
      ...(known(s.businessAddress) && { address: { "@type": "PostalAddress", streetAddress: s.businessAddress, addressCountry: "IN" } }),
      ...(known(s.foundedYear) && { foundingDate: s.foundedYear }),
      ...(known(s.founderName) && { founder: s.founderName!.split(/,|&|\band\b/).map((n) => n.trim()).filter(Boolean).map((name) => ({ "@type": "Person", name })) }),
      ...(known(s.gstin) && { taxID: s.gstin }),
      ...((s.instagramUrl || s.googleBusinessUrl) && { sameAs: [s.instagramUrl, s.googleBusinessUrl].filter(Boolean) }),
      ...((s.supportPhone || s.supportEmail) && {
        contactPoint: { "@type": "ContactPoint", contactType: "customer support", ...(s.supportPhone && { telephone: s.supportPhone }), ...(s.supportEmail && { email: s.supportEmail }), areaServed: "IN", availableLanguage: ["en", "hi"] },
      }),
      hasMerchantReturnPolicy: RETURNS,
    },
    {
      "@type": "WebSite",
      "@id": SITE,
      name: "Mirasha",
      url: SITE_URL,
      publisher: { "@id": ORG },
      inLanguage: "en-IN",
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
  ];
}

/** Everything a search result can show: price, old price, stock, delivery, stars and real customer reviews. */
export function productLd(p: Product, s: SiteSettings, { category, reviews = [] }: { category?: string; reviews?: Review[] } = {}) {
  const url = abs(`/products/${p.slug}`);
  const extra = [["Form", p.form], ["Key ingredients", p.keyIngredients.map((i) => known(i.name)).filter(Boolean).join(", ")], ["Dosage", p.dosage], ["Shelf life", p.shelfLife], ["Storage", p.storage], ["Sanskrit name", p.sanskritName], ...p.certifications.map((c) => ["Certification", c])].filter(([, v]) => known(v));
  const images = photosOf(p);
  return {
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    ...(known(p.sanskritName) && { alternateName: p.sanskritName }),
    description: p.description || productDescription(p),
    ...(images.length > 0 && { image: images }),
    sku: p.variants[0]?.sku,
    brand: { "@type": "Brand", name: p.brand || "Mirasha" },
    url,
    ...(category && { category }),
    ...(p.tags.length > 0 && { keywords: p.tags.join(", ") }),
    ...(known(p.countryOfOrigin) && { countryOfOrigin: { "@type": "Country", name: p.countryOfOrigin } }),
    ...(extra.length > 0 && { additionalProperty: extra.map(([name, value]) => ({ "@type": "PropertyValue", name, value })) }),
    ...(p.reviewCount > 0 && p.rating > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } }),
    ...(reviews.length > 0 && {
      review: reviews.slice(0, 10).map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: r.name },
        datePublished: r.at?.slice(0, 10),
        reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
        ...(r.title && { name: r.title }),
        ...(r.text && { reviewBody: r.text }),
      })),
    }),
    offers: p.variants.map((v) => {
      const delivery = shipping(v.price, s);
      return {
        "@type": "Offer",
        sku: v.sku,
        name: v.label,
        price: v.price,
        priceCurrency: p.currency || "INR",
        ...(v.mrp > v.price && { priceSpecification: { "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: v.mrp, priceCurrency: p.currency || "INR" } }),
        availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        url,
        seller: { "@id": ORG },
        ...(delivery && { shippingDetails: delivery }),
        hasMerchantReturnPolicy: RETURNS,
      };
    }),
  };
}

export const faqLd = (questions: { q: string; a: string }[]) => ({
  "@type": "FAQPage",
  mainEntity: questions.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

/** A page that lists products or articles. */
export const collectionLd = ({ path, name, description, items }: { path: string; name: string; description: string; items: { name: string; path: string }[] }) => ({
  "@type": "CollectionPage",
  "@id": `${abs(path)}#page`,
  url: abs(path),
  name,
  description,
  isPartOf: { "@id": SITE },
  mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.path) })) },
});

export function articleLd(post: Post, products: Product[] = []) {
  const words = (post.sections ?? []).flatMap((s) => [s.heading, ...(s.body ?? []), ...(s.points ?? [])]).join(" ").split(/\s+/).filter(Boolean).length;
  return {
    "@type": "BlogPosting",
    "@id": `${abs(`/blog/${post.slug}`)}#article`,
    headline: post.title,
    description: post.excerpt,
    image: [abs(post.cover)],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt && post.updatedAt > post.publishedAt ? post.updatedAt : post.publishedAt,
    author: { "@type": "Organization", "@id": ORG, name: "Mirasha", url: SITE_URL },
    publisher: { "@type": "Organization", "@id": ORG, name: "Mirasha", logo: { "@type": "ImageObject", url: abs("/brand/mirasha-logo.png") } },
    mainEntityOfPage: abs(`/blog/${post.slug}`),
    articleSection: post.category,
    inLanguage: "en-IN",
    ...(words > 0 && { wordCount: words }),
    ...(products.length > 0 && { mentions: products.map((p) => ({ "@type": "Thing", name: p.name, url: abs(`/products/${p.slug}`) })) }),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}
