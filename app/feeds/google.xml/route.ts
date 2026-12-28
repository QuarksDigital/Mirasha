import { getCategories, getProducts, getSettings } from "@/lib/api";
import { productDescription } from "@/lib/product-seo";
import { abs, photosOf } from "@/lib/seo";

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/**
 * The product list Google Merchant Center (and Bing, Meta, Pinterest) reads for product listings
 * with photo and price. Add this address there once; new products and prices follow by themselves.
 */
export async function GET() {
  const [products, categories, s] = await Promise.all([getProducts(), getCategories(), getSettings()]);
  const items = products.flatMap((p) => {
    const [photo, ...more] = photosOf(p);
    if (!photo) return []; // a listing needs a photo
    return p.variants.map((v) => {
      const several = p.variants.length > 1;
      const fields: [string, unknown][] = [
        ["g:id", v.sku || p.slug],
        ["g:title", `${p.brand || "Mirasha"} ${p.name}${v.label && !p.isCombo ? `, ${v.label}` : ""}`.slice(0, 150)],
        ["g:description", (p.description || productDescription(p)).slice(0, 5000)],
        ["g:link", abs(`/products/${p.slug}`)],
        ["g:image_link", photo],
        ...more.slice(0, 10).map((m): [string, unknown] => ["g:additional_image_link", m]),
        ["g:availability", v.stock > 0 ? "in_stock" : "out_of_stock"],
        ["g:price", `${Math.max(v.mrp || 0, v.price).toFixed(2)} INR`],
        ...(v.mrp > v.price ? [["g:sale_price", `${v.price.toFixed(2)} INR`] as [string, unknown]] : []),
        ["g:brand", p.brand || "Mirasha"],
        ["g:condition", "new"],
        ["g:identifier_exists", "no"],
        ...(several ? [["g:item_group_id", p.slug] as [string, unknown], ["g:size", v.label] as [string, unknown]] : []),
        ...(p.isCombo ? [["g:is_bundle", "yes"] as [string, unknown]] : []),
        ["g:product_type", categories.find((c) => c.slug === p.category)?.name ?? ""],
      ];
      const delivery = s.shippingFee === undefined ? "" : `<g:shipping><g:country>IN</g:country><g:price>${(v.price >= (s.freeShippingAbove ?? Infinity) ? 0 : s.shippingFee).toFixed(2)} INR</g:price></g:shipping>`;
      return `<item>${fields.filter(([, value]) => value !== "").map(([k, value]) => `<${k}>${esc(value)}</${k}>`).join("")}${delivery}</item>`;
    });
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Mirasha</title><link>${abs("/")}</link><description>Mirasha products</description>\n${items.join("\n")}\n</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
