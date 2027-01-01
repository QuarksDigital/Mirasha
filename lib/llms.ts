import { getCategories, getOffers, getPost, getPosts, getProducts, getSettings } from "./api";
import { siteQuestions } from "./faq";
import { formatPrice } from "./format";
import { FINAL_SALE, POLICIES } from "./policies";
import { known, productDescription, productQuestions } from "./product-seo";
import { abs, startedLine } from "./seo";
import { categoryPath, inCategory } from "./shop";
import type { Product } from "./types";

const priceOf = (p: Product) => p.variants.map((v) => `${v.label ? `${v.label} ` : ""}${formatPrice(v.price)}${v.stock > 0 ? "" : " (out of stock)"}`).join(", ");
const DISCLAIMER = "These products are not intended to diagnose, treat, cure or prevent any disease. Nothing here is medical advice.";

/** /llms.txt: a short guide to the shop for AI assistants, always made from the live products. */
export async function shortGuide() {
  const [products, categories, posts, offers, s] = await Promise.all([getProducts(), getCategories(), getPosts(), getOffers(), getSettings()]);
  const line = (p: Product) => `- [${p.name}](${abs(`/products/${p.slug}`)}): ${known(p.tagline) || productDescription(p)}${/[.!?]$/.test(known(p.tagline)) ? "" : "."} ${priceOf(p)}`;
  const listed = new Set<string>();
  const groups = categories.map((c) => {
    const own = products.filter((p) => inCategory(p, c.slug) && !listed.has(p.slug));
    own.forEach((p) => listed.add(p.slug));
    return own.length ? `## ${c.name}\n\n${c.description ? `${c.description}. ` : ""}Page: ${abs(categoryPath(c.slug))}\n\n${own.map(line).join("\n")}` : "";
  });
  const rest = products.filter((p) => !listed.has(p.slug));
  return [
    "# Mirasha",
    "> Mirasha is an Ayurvedic and modern wellness brand from India, sold online at www.mirasha.in: Shilajit, gummies, capsules, tablets, oils, juices and combos, delivered across India." + (startedLine(s) && ` ${startedLine(s)}`),
    [
      "- Prices are in Indian rupees and include GST. This list follows the shop, so new products and prices appear here by themselves.",
      `- Delivery is free on orders of ${formatPrice(s.freeShippingAbove ?? 799)} or more, otherwise ${formatPrice(s.shippingFee ?? 69)}.`,
      `- ${FINAL_SALE}`,
      `- ${DISCLAIMER}`,
      `- Everything about every product and article in one file: ${abs("/llms-full.txt")}`,
    ].join("\n"),
    ...groups,
    rest.length ? `## More products\n\n${rest.map(line).join("\n")}` : "",
    offers.length ? `## Current offers\n\n${offers.map((o) => `- ${o.title}${o.detail ? `: ${o.detail}` : ""}${o.code ? ` (code ${o.code})` : ""}`).join("\n")}` : "",
    posts.length ? `## Guides\n\n${posts.map((p) => `- [${p.title}](${abs(`/blog/${p.slug}`)}): ${p.excerpt}`).join("\n")}` : "",
    `## Help and policies\n\n- [Frequently asked questions](${abs("/faq")})\n${POLICIES.map((p) => `- [${p.title}](${abs(`/policies/${p.slug}`)}): ${p.description}`).join("\n")}\n- [About us](${abs("/about")})\n- [Contact](${abs("/contact")})`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** /llms-full.txt: every product, answer and article written out. */
export async function fullGuide() {
  const [short, products, groups, posts] = await Promise.all([shortGuide(), getProducts(), siteQuestions(), getPosts()]);
  const articles = await Promise.all(posts.map((p) => getPost(p.slug)));
  return [
    short,
    "# Products in detail",
    ...products.map((p) =>
      [
        `## ${p.name}`,
        [`- Page: ${abs(`/products/${p.slug}`)}`, `- Price: ${priceOf(p)}`, known(p.form) && `- Form: ${known(p.form)}`, p.reviewCount > 0 && `- Rating: ${p.rating} out of 5 from ${p.reviewCount} customer reviews`].filter(Boolean).join("\n"),
        p.description,
        ...productQuestions(p).map((f) => `**${f.q}** ${f.a}`),
      ].filter(Boolean).join("\n\n")
    ),
    "# Frequently asked questions",
    ...groups.flatMap((g) => g.items.map((f) => `**${f.q}** ${f.a}`)),
    articles.length ? "# Guides" : "",
    ...articles.flatMap((a) => (a ? [`## ${a.title}`, abs(`/blog/${a.slug}`), a.excerpt, ...(a.sections ?? []).map((s) => [`### ${s.heading}`, ...(s.body ?? []), (s.points ?? []).map((x) => `- ${x}`).join("\n")].filter(Boolean).join("\n\n"))] : [])),
    DISCLAIMER,
  ]
    .filter(Boolean)
    .join("\n\n");
}
