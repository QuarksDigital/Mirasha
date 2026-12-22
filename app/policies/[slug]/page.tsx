import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { T } from "@/components/edit/T";
import { getPolicies, getSettings } from "@/lib/api";
import { cleanHtml } from "@/lib/clean-html";
import { POLICIES } from "@/lib/policies";
import { pageMeta } from "@/lib/seo";

export const generateStaticParams = () => POLICIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const policy = POLICIES.find((p) => p.slug === slug);
  return policy ? pageMeta({ path: `/policies/${slug}`, title: policy.title, description: policy.description }) : { title: "Page not found", robots: { index: false } };
}

export default function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  return (
    <div className="pt-[var(--nav)]">
      <div className="container-x pb-32 pt-8 md:pt-10">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[36px] bg-bone" />}>
          <Policy params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Policy({ params }: { params: PageProps<"/policies/[slug]">["params"] }) {
  const { slug } = await params;
  const policy = POLICIES.find((p) => p.slug === slug);
  if (!policy) notFound();
  const [written, settings] = await Promise.all([getPolicies(), getSettings()]);
  const own = written[policy.key];

  return (
    <div className="grid gap-12 lg:grid-cols-[14rem_1fr] lg:gap-20">
      <nav className="flex flex-wrap gap-2 text-sm lg:flex-col lg:gap-3" aria-label="Policies">
        {POLICIES.map((p) => (
          <Link key={p.slug} href={`/policies/${p.slug}`} aria-current={p.slug === slug ? "page" : undefined} className={p.slug === slug ? "font-semibold" : "text-muted hover:text-ink"}>
            {p.title}
          </Link>
        ))}
        <Link href="/contact" className="text-muted hover:text-ink">
          Contact us
        </Link>
      </nav>
      <article className="max-w-2xl">
        <h1 className="headline text-4xl md:text-6xl">{policy.title}</h1>
        {own?.body ? (
          <div className="prose-policy mt-10" dangerouslySetInnerHTML={{ __html: cleanHtml(own.body) }} />
        ) : (
          <div className="mt-10 space-y-9">
            {policy.text(settings).map(([title, body], i) => (
              <section key={i}>
                <T as="h2" k={`policy.${slug}.${i}.title`} d={title} className="text-xl font-semibold tracking-tight" />
                <T as="p" k={`policy.${slug}.${i}.body`} d={body} multiline className="mt-2 leading-relaxed text-muted" />
              </section>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
