import Link from "next/link";
import { T } from "@/components/edit/T";
import Icon, { type IconName } from "@/components/ui/Icon";
import { getSettings } from "@/lib/api";
import Logo from "./Logo";

// Only what people look for at the end of a page. Account and cart are in the header already.
const COLUMNS = [
  {
    id: "shop",
    title: "Shop",
    links: [
      { id: "products", href: "/shop", label: "All products" },
      { id: "offers", href: "/offers", label: "Offers & combos" },
      { id: "journal", href: "/blog", label: "Journal" },
      { id: "about", href: "/about", label: "About us" },
    ],
  },
  {
    id: "help",
    title: "Help",
    links: [
      { id: "contact", href: "/contact", label: "Contact us" },
      { id: "faq", href: "/faq", label: "FAQs" },
      { id: "shipping", href: "/policies/shipping", label: "Shipping & delivery" },
      { id: "returns", href: "/policies/returns", label: "Returns & exchanges" },
    ],
  },
];
const LEGAL = [
  { id: "privacy", href: "/policies/privacy", label: "Privacy" },
  { id: "terms", href: "/policies/terms", label: "Terms" },
];

export default async function Footer() {
  const s = await getSettings();
  const ways = [
    s.instagramUrl && { icon: "instagram", label: "Mirasha on Instagram", href: s.instagramUrl },
    s.whatsappNumber && { icon: "chat", label: "WhatsApp us", href: `https://wa.me/${s.whatsappNumber}` },
    s.supportEmail && { icon: "mail", label: "Email us", href: `mailto:${s.supportEmail}` },
    s.googleBusinessUrl && { icon: "pin", label: "Mirasha on Google", href: s.googleBusinessUrl },
  ].filter(Boolean) as { icon: IconName; label: string; href: string }[];

  return (
    <footer className="bg-brand text-sm text-white/70">
      {/* the extra room at the bottom on phones keeps the last line clear of the chat buttons */}
      <div className="container-x container-wide pb-36 pt-14 md:pb-10 md:pt-16">
        <div className="flex flex-col gap-12 md:flex-row md:justify-between">
          <div>
            <span className="text-[#c9a45c]">
              <Logo height={34} />
            </span>
            <T as="p" k="footer.tagline" d="The Art of Inner Harmony" className="tagline mt-3 text-lg text-[#e8dcc0]" />
            <ul className="mt-6 flex gap-2.5">
              {ways.map((w) => (
                <li key={w.icon}>
                  <a href={w.href} aria-label={w.label} title={w.label} {...(!w.href.startsWith("mailto:") && { target: "_blank", rel: "noreferrer" })} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/85 transition-colors hover:border-[#c9a45c] hover:text-[#c9a45c]">
                    <Icon name={w.icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:gap-20 lg:gap-28">
            {COLUMNS.map((col) => (
              <nav key={col.id} aria-label={col.title}>
                <T as="p" k={`footer.${col.id}.title`} d={col.title} className="mb-4 font-semibold text-white" />
                <ul className="space-y-3">
                  {col.links.map((l) => (
                    <li key={l.id}>
                      <Link href={l.href} className="transition-colors hover:text-white">
                        <T k={`footer.link.${l.id}`} d={l.label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-white/55 md:flex-row md:items-center md:justify-between md:gap-8 md:pr-16">
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <T k="footer.copyright" d="© Mirasha. All rights reserved." />
            {LEGAL.map((l) => (
              <Link key={l.id} href={l.href} className="transition-colors hover:text-white">
                <T k={`footer.link.${l.id}`} d={l.label} />
              </Link>
            ))}
          </p>
          <T as="p" k="footer.disclaimer" d="These products are not intended to diagnose, treat, cure or prevent any disease." />
        </div>
      </div>
    </footer>
  );
}
