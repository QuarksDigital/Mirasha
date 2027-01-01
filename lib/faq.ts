import { getPageContent, getPolicies, getSettings } from "./api";
import { POLICIES } from "./policies";

export type Question = { q: string; a: string };
export type QuestionGroup = { title: string; link: { href: string; label: string }; items: Question[] };

const plain = (html: string) =>
  html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

// the question each paragraph of a policy answers, in the order of lib/policies.ts ("" = leave it out)
const ASKED: Record<string, string[]> = {
  shipping: ["Where does Mirasha deliver?", "How much does delivery cost?", "Is cash on delivery available?", "How long does delivery take?", "How do I track my order?", ""],
  returns: ["Can I return or exchange a product?", "What if a product arrives damaged or wrong?", "How do I ask for an exchange?", "Does Mirasha give refunds?", "Can I cancel an order or change its address?"],
  terms: ["", "Do the prices include GST?", "Are Mirasha products medicines?", "", ""],
};

/**
 * Common questions with their answers, for the questions page and for AI assistants (llms.txt).
 * The answers are the shop's own policies and settings, so they can't contradict the policy pages.
 */
export async function siteQuestions(): Promise<QuestionGroup[]> {
  const [s, written, typed] = await Promise.all([getSettings(), getPolicies(), getPageContent()]);

  const fromPolicy = (slug: string): Question[] => {
    const policy = POLICIES.find((p) => p.slug === slug)!;
    const own = written[policy.key]?.body;
    if (own) {
      const text = plain(own);
      return [{ q: `What is Mirasha's policy on ${policy.title.toLowerCase()}?`, a: text.length > 700 ? `${text.slice(0, 700).replace(/\s+\S*$/, "")}… The full text is on the ${policy.title} page.` : text }];
    }
    return policy.text(s).flatMap(([, body], i) => {
      const edited = typed[`policy.${slug}.${i}.body`];
      return ASKED[slug][i] ? [{ q: ASKED[slug][i], a: typeof edited === "string" ? edited : body }] : [];
    });
  };
  const contact = [s.whatsappNumber && `WhatsApp ${s.supportPhone || `+${s.whatsappNumber}`}`, s.supportEmail && `email ${s.supportEmail}`].filter(Boolean).join(" or ");

  const groups: QuestionGroup[] = [
    {
      title: "Products",
      link: { href: "/shop", label: "Shop all products" },
      items: [
        { q: "What is Mirasha?", a: "Mirasha is an Ayurvedic and modern wellness brand from India. The range has Shilajit, gummies, capsules, tablets, oils, juices and money-saving combos." },
        { q: "Which Mirasha product is right for me?", a: "The shop is grouped by what each product supports, such as energy, sleep, digestion, skin and hair. You can also search for a need, like better sleep or hair fall, or ask Mira, the assistant on this website." },
        ...(written.terms?.body ? [] : fromPolicy("terms")),
      ],
    },
    {
      title: "Ordering and payment",
      link: { href: "/offers", label: "See current offers" },
      items: [
        { q: "How do I place an order?", a: "Open a product, choose the size and press Add to cart or Buy now. Sign in, enter your delivery address and pay on the secure payment page. Your order then appears in My account." },
        { q: "How can I pay?", a: "The secure payment page shows the payment methods available for your order. Mirasha never sees or stores your card number." },
        { q: "Can I use more than one coupon?", a: "One coupon can be used per order. The cart shows which coupons fit your order and how much each one saves." },
      ],
    },
    { title: "Delivery", link: { href: "/policies/shipping", label: "Shipping & delivery" }, items: fromPolicy("shipping") },
    { title: "Returns and exchanges", link: { href: "/policies/returns", label: "Returns & exchanges" }, items: fromPolicy("returns") },
    { title: "Help", link: { href: "/contact", label: "Contact us" }, items: contact ? [{ q: "How do I contact Mirasha?", a: `Reach us on ${contact}.${s.supportHours ? ` Hours: ${s.supportHours}.` : ""}` }] : [] },
  ];
  return groups.filter((g) => g.items.length);
}
