import { T } from "@/components/edit/T";
import Link from "next/link";
import Logo from "./Logo";
import { getSettings } from "@/lib/api";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All products" },
      { href: "/offers", label: "Offers & combos" },
      { href: "/blog", label: "The journal" },
      { href: "/#trusted-trails", label: "Reviews" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in / Register" },
      { href: "/account", label: "My orders" },
      { href: "/cart", label: "Cart" },
      { href: "/checkout", label: "Checkout" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/policies/shipping", label: "Shipping & delivery" },
      { href: "/policies/returns", label: "Returns & refunds" },
      { href: "/policies/privacy", label: "Privacy policy" },
      { href: "/policies/terms", label: "Terms of use" },
      { href: "/contact", label: "Contact us" },
      { href: "/faq", label: "Questions and answers" },
    ],
  },
];

export default async function Footer() {
  const s = await getSettings();
  const contact = [
    s.instagramUrl && { label: "@mirasha.wellness", href: s.instagramUrl, external: true },
    s.whatsappNumber && { label: `WhatsApp ${s.supportPhone ?? ""}`.trim(), href: `https://wa.me/${s.whatsappNumber}`, external: true },
    s.supportEmail && { label: s.supportEmail, href: `mailto:${s.supportEmail}` },
    { label: "Delhi NCR, India", key: "footer.address" },
  ].filter(Boolean) as { label: string; href?: string; external?: boolean; key?: string }[];

  return (
    <footer className="bg-brand text-[13px] text-white/65">
      <div className="container-x container-wide py-16">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <span className="text-[#c9a45c]">
              <Logo height={30} />
            </span>
            <T as="p" k="footer.tagline" d="The Art of Inner Harmony" className="tagline mt-3 text-base text-[#e8dcc0]" />
            <T as="p" k="footer.about" d="Premium Ayurvedic and modern wellness formulations. Made in India." className="mt-4 max-w-xs leading-relaxed" />
            <T as="p" k="footer.domain" d="www.mirasha.in" className="mt-4 text-white/45" />
          </div>
          {COLUMNS.map((col, ci) => (
            <div key={col.title}>
              <T as="p" k={`footer.col${ci}.title`} d={col.title} className="mb-3 font-semibold text-[#c9a45c]" />
              <ul className="space-y-2.5">
                {col.links.map((l, li) => (
                  <li key={l.label}>
                    <Link href={l.href} className="transition-colors hover:text-white">
                      <T k={`footer.col${ci}.link${li}`} d={l.label} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <T as="p" k="footer.contact.title" d="Contact" className="mb-3 font-semibold text-[#c9a45c]" />
            <ul className="space-y-2.5">
              {contact.map((c) => (
                <li key={c.label}>
                  {c.href ? (
                    <a href={c.href} className="transition-colors hover:text-white" {...(c.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {c.label}
                    </a>
                  ) : c.key ? (
                    <T k={c.key} d={c.label} />
                  ) : (
                    c.label
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs md:flex-row md:justify-between">
          <T as="p" k="footer.copyright" d="Copyright © 2026 Mirasha. All rights reserved." />
          <T as="p" k="footer.disclaimer" d="These products are not intended to diagnose, treat, cure or prevent any disease." />
        </div>
      </div>
    </footer>
  );
}
