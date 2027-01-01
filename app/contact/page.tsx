import type { Metadata } from "next";
import Link from "next/link";
import { T } from "@/components/edit/T";
import { getSettings } from "@/lib/api";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ path: "/contact", title: "Contact us", description: "Reach Mirasha on WhatsApp, by phone or by email for help with orders, deliveries and products." });

export default async function ContactPage() {
  const s = await getSettings();
  const ways = [
    s.whatsappNumber && { title: "WhatsApp", text: s.supportPhone || `+${s.whatsappNumber}`, href: `https://wa.me/${s.whatsappNumber}`, external: true },
    s.supportPhone && { title: "Phone", text: s.supportPhone, href: `tel:${s.supportPhone.replace(/[^\d+]/g, "")}` },
    s.supportEmail && { title: "Email", text: s.supportEmail, href: `mailto:${s.supportEmail}` },
    s.googleBusinessUrl && { title: "Google", text: "See us on Google Maps", href: s.googleBusinessUrl, external: true },
  ].filter(Boolean) as { title: string; text: string; href: string; external?: boolean }[];
  const facts = [
    ["Business name", s.businessName],
    ["Address", s.businessAddress],
    ["GSTIN", s.gstin],
    ["FSSAI licence", s.fssai],
    ["Grievance officer", s.grievanceOfficer],
  ].filter(([, v]) => v);

  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x pb-32 pt-8 md:pt-10">
        <T as="p" k="contact.eyebrow" d="Support" className="eyebrow" />
        <T as="h1" k="contact.title" d="We're here to help." className="headline mt-3 text-5xl md:text-7xl" />
        <T as="p" k="contact.text" d="Questions about a product, an order or a delivery? Send us a message." className="mt-4 max-w-xl text-lg text-muted" />
        {s.supportHours && <p className="mt-2 text-muted">{s.supportHours}</p>}
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {ways.map((w) => (
            <li key={w.title}>
              <a href={w.href} {...(w.external && { target: "_blank", rel: "noreferrer" })} className="block h-full rounded-[28px] bg-bone p-7 hover:bg-brand-soft">
                <span className="text-xl font-semibold tracking-tight">{w.title}</span>
                <span className="mt-2 block break-words text-brand">{w.text}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-muted">
          Already ordered?{" "}
          <Link href="/account#orders" className="link">
            Track it or get help with it in My account ›
          </Link>
        </p>
        {facts.length > 0 && (
          <dl className="mt-14 max-w-2xl divide-y divide-line/70 border-y border-line/70 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3">
                <dt className="text-muted">{k}</dt>
                <dd className="whitespace-pre-line">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
