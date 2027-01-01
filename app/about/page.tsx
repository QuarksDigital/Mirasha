import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/edit/Photo";
import { T } from "@/components/edit/T";
import Icon, { type IconName } from "@/components/ui/Icon";
import { getCategories, getSettings } from "@/lib/api";
import { abs, breadcrumbLd, jsonLd, organizationLd, pageMeta, startedLine } from "@/lib/seo";
import { categoryPath } from "@/lib/shop";

const DESCRIPTION = "Mirasha is an Ayurvedic and modern wellness brand from Delhi NCR, India. Who we are, what we make and what you can expect from us.";
export const metadata: Metadata = pageMeta({ path: "/about", title: "About us", description: DESCRIPTION });

// Everything here is true of the website as it is. Facts about the company (founder, makers, licences) only
// belong here once the shop has given them: the year and the founders' names come from Settings. The founders'
// photos are not shown, the shop asked for the names only; each text can be changed on the page in edit mode.
const PROMISES: { icon: IconName; title: string; body: string }[] = [
  { icon: "list", title: "Clear information", body: "Every product page says what is inside, how to use it and who should be careful with it." },
  { icon: "leaf", title: "Wellness, not miracles", body: "Our products support everyday wellbeing. They are not medicines, and we won't tell you that they are." },
  { icon: "star", title: "Reviews from real buyers", body: "Only people who bought a product here can review it, good or bad." },
  { icon: "chat", title: "People who answer", body: "Write to us on WhatsApp or by email when you have a question about a product or an order." },
];

export default async function AboutPage() {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const started = startedLine(s);
  const facts = [
    ["Business name", s.businessName],
    ["Address", s.businessAddress],
    ["GSTIN", s.gstin],
    ["FSSAI licence", s.fssai],
  ].filter(([, v]) => v);

  return (
    <div className="pt-[var(--nav)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(...organizationLd(s), { "@type": "AboutPage", url: abs("/about"), name: "About Mirasha", description: DESCRIPTION }, breadcrumbLd([{ name: "About us", path: "/about" }]))}
      />
      <section className="container-x pt-8 md:pt-10">
        <T as="p" k="about.eyebrow" d="About us" className="eyebrow" />
        <T as="h1" k="about.title" d="Old wisdom, made for everyday life." className="headline mt-3 max-w-4xl text-4xl md:text-7xl" />
        <T as="p" k="about.intro" d="Mirasha is an Ayurvedic and modern wellness brand from Delhi NCR, India. We bring traditional herbs and everyday nutrition together, in forms that are easy to take." multiline className="mt-6 max-w-2xl text-lg leading-relaxed text-muted md:text-xl" />
        {started && <p className="mt-4 text-lg font-medium md:text-xl">{started}</p>}
      </section>

      <section className="container-x mt-14 grid items-center gap-10 md:mt-20 md:grid-cols-2 md:gap-16">
        <Photo k="about.photo" d="/products/white/energy-focus-stack.jpg" alt="Mirasha products" sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[5/4] rounded-[28px] md:aspect-[5/6] md:rounded-[36px]" />
        <div>
          <T as="h2" k="about.story.title" d="Good habits only help when you keep them." className="headline text-3xl md:text-5xl" />
          <T
            as="p"
            k="about.story.body"
            d={"That is the idea behind Mirasha. Shilajit, moringa and sea buckthorn stand next to magnesium, collagen and vitamin B12, as resin, gummies, capsules, tablets, oils and juices. You choose the form that fits your day, so it becomes part of it.\n\nWe call it The Art of Inner Harmony: small, steady steps instead of quick fixes."}
            multiline
            className="mt-6 leading-relaxed text-muted md:text-lg"
          />
          <Link href="/shop" className="btn btn-brand mt-8">
            See all products
          </Link>
        </div>
      </section>

      <section className="mt-20 bg-bone py-16 md:mt-28 md:py-24">
        <div className="container-x">
          <T as="h2" k="about.promise.title" d="What you can expect from us." className="headline text-3xl md:text-5xl" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map((p, i) => (
              <li key={p.title} className="rounded-[28px] bg-paper p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Icon name={p.icon} />
                </span>
                <T as="h3" k={`about.promise.${i}.title`} d={p.title} className="mt-5 text-lg font-semibold tracking-tight" />
                <T as="p" k={`about.promise.${i}.body`} d={p.body} className="mt-2 text-sm leading-relaxed text-muted" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-x py-16 md:py-24">
        <T as="h2" k="about.range.title" d="What we make." className="headline text-3xl md:text-5xl" />
        <ul className="mt-8 flex flex-wrap gap-2.5">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={categoryPath(c.slug)} className="inline-flex min-h-11 items-center rounded-full border border-line px-5 font-medium transition-colors hover:border-brand hover:text-brand">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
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
        <p className="mt-12 text-muted">
          Questions?{" "}
          <Link href="/contact" className="link">
            Contact us ›
          </Link>
        </p>
      </section>
    </div>
  );
}
