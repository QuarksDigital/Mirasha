import type { Metadata } from "next";
import Link from "next/link";
import { T } from "@/components/edit/T";
import { siteQuestions } from "@/lib/faq";
import { breadcrumbLd, faqLd, jsonLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/faq",
  title: "Frequently asked questions",
  description: "Answers about ordering from Mirasha: choosing a product, payment, coupons, delivery across India, tracking, and damaged or wrong items.",
});

export default async function FaqPage() {
  const groups = await siteQuestions();
  return (
    <div className="pt-[var(--nav)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd(groups.flatMap((g) => g.items)), breadcrumbLd([{ name: "Frequently asked questions", path: "/faq" }]))} />
      <div className="container-x pb-32 pt-8 md:pt-10">
        <T as="p" k="faq.eyebrow" d="Support" className="eyebrow" />
        <T as="h1" k="faq.title" d="Frequently asked questions" className="headline mt-3 text-4xl md:text-7xl" />
        <div className="mt-14 max-w-3xl space-y-14">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="text-2xl font-semibold tracking-tight">{g.title}</h2>
              <div className="mt-4 divide-y divide-line/70 border-y border-line/70">
                {g.items.map((f) => (
                  <details key={f.q} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium">
                      {f.q}
                      <span className="text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                    </summary>
                    <p className="whitespace-pre-line pb-5 leading-relaxed text-muted">{f.a}</p>
                  </details>
                ))}
              </div>
              <Link href={g.link.href} className="link mt-4 inline-block">
                {g.link.label} ›
              </Link>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
