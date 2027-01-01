import { formatPrice } from "./format";
import type { Product } from "./types";

/*
 * What search engines and AI assistants are told about a product. Everything is made from the
 * product's own details, so a new product has it the moment it is saved, from the admin panel or
 * from Shopify. "Search title" and "Search description" on a product replace the automatic ones.
 */

const UNFINISHED = /\((placeholder|to be confirmed)\)|to be (added|confirmed)|^\s*-+\s*$/i;
/** A detail that is filled in, or "" while it is only a placeholder. */
export const known = (v?: string | null) => (v && !UNFINISHED.test(v) ? v.trim() : "");

const TITLE = 50; // " - Mirasha" is added after it; Google shows about 60 characters
const DESCRIPTION = 158;

const flat = (s?: string) => (s ?? "").replace(/\s+/g, " ").trim();
const sentence = (s?: string) => {
  const t = known(flat(s)).replace(/[.;,]+$/, "");
  return t ? `${t[0].toUpperCase()}${t.slice(1)}${/[!?]$/.test(t) ? "" : "."}` : "";
};
const sentences = (s?: string) => flat(s).match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g)?.map((x) => x.trim()) ?? [];
function cut(s: string, max: number) {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:-]+$/, "")}…`;
}
/** " (30 g)" for a product sold in one size; combos have long lists there */
const size = (p: Product) => (p.variants.length === 1 && !p.isCombo && p.variants[0].label && p.variants[0].label.length <= 14 ? ` (${p.variants[0].label})` : "");

export function productTitle(p: Product) {
  const own = flat(p.seoTitle);
  if (own) return own;
  const line = known(flat(p.tagline)).replace(/\.$/, "");
  const repeats = line.toLowerCase() === p.name.toLowerCase();
  const options = [...(line && !repeats ? [`${p.name}${size(p)} - ${line}`, `${p.name} - ${line}`] : []), `${p.name}${size(p)}`];
  return options.find((t) => t.length <= TITLE) ?? p.name;
}

export function productDescription(p: Product) {
  const own = flat(p.seoDescription);
  if (own) return cut(own, 300);
  const brand = p.brand || "Mirasha";
  const name = p.name.toLowerCase().startsWith(brand.toLowerCase()) ? p.name : `${brand} ${p.name}`;
  const end = "Buy online, delivered across India.";
  const first = known(flat(p.tagline)) || sentences(p.description)[0] || "";
  let text = cut(first ? `${name}${size(p)}: ${sentence(first)}` : `${name}${size(p)}.`, DESCRIPTION - end.length - 1);
  for (const more of [...p.benefits.map(sentence), ...sentences(p.description)]) {
    if (more && !text.includes(more) && text.length + more.length + end.length + 2 <= DESCRIPTION) text += ` ${more}`;
  }
  return `${text} ${end}`;
}

/** The product's own questions, then the ones its details already answer. Shown on the page and given to search engines. */
export function productQuestions(p: Product): { q: string; a: string }[] {
  const own = p.faq.filter((f) => f?.q?.trim() && f?.a?.trim());
  const asked = own.map((f) => f.q.toLowerCase()).join(" | ");
  const n = p.name;
  const parts = p.components ?? [];
  const what = parts.length
    ? `${n} is a combo of ${parts.map((c) => `${c.name}${c.label ? ` (${c.quantity > 1 ? `${c.quantity} x ` : ""}${c.label})` : ""}`).join(" and ")}.`
    : sentences(p.description).slice(0, 2).join(" ");
  const ingredients = p.keyIngredients.filter((i) => known(i.name)).map((i) => [i.name, known(i.amount) && `(${known(i.amount)})`].filter(Boolean).join(" ")).join(", ");
  const prices = p.variants.map((v) => `${v.label ? `${v.label}: ` : ""}${formatPrice(v.price)}${v.mrp > v.price ? ` (MRP ${formatPrice(v.mrp)})` : ""}`).join("; ");
  const made: [string, string, RegExp][] = [
    [`What is ${n}?`, known(what), /what is/],
    [`What are the benefits of ${n}?`, p.benefits.map(sentence).filter(Boolean).join(" "), /benefit|good for|help/],
    [`How do I use ${n}?`, [sentence(p.dosage), known(p.howToUse)].filter(Boolean).join(" "), /how .*(use|take|apply|drink|eat)|dosage|dose/],
    [`What is in ${n}?`, ingredients && !parts.length ? `Key ingredients: ${ingredients}.` : "", /ingredient|made of|contain/],
    [`Who should be careful with ${n}?`, p.precautions.map(sentence).filter(Boolean).join(" "), /safe|side effect|pregnan|careful|avoid/],
    [`What does ${n} cost?`, prices ? `${prices}. Prices include GST.` : "", /price|cost/],
    [`How should I store ${n}?`, [sentence(p.storage), known(p.shelfLife) && `Shelf life: ${sentence(p.shelfLife)}`].filter(Boolean).join(" "), /store|storage|shelf|expir/],
  ];
  return [...own, ...made.filter(([, a, same]) => a && !same.test(asked)).map(([q, a]) => ({ q, a }))];
}
