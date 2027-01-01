import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AddToCart from "@/components/product/AddToCart";
import DealTag from "@/components/product/DealTag";
import { EditButton } from "@/components/edit/EditButton";
import Gallery from "@/components/product/Gallery";
import Reviews from "@/components/product/Reviews";
import ProductCard from "@/components/product/ProductCard";
import Stars from "@/components/product/Stars";
import { ProductSeen } from "@/components/providers/Analytics";
import Icon from "@/components/ui/Icon";
import { getCategories, getProduct, getProducts, getReviews, getSettings } from "@/lib/api";
import { known, productDescription, productQuestions, productTitle } from "@/lib/product-seo";
import { breadcrumbLd, faqLd, jsonLd, pageMeta, productLd } from "@/lib/seo";
import { categoryPath } from "@/lib/shop";
import { isUploaded } from "@/lib/upload";

export async function generateStaticParams() {
  const products = await getProducts();
  // Cache Components requires at least one param; the placeholder renders a 404.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) return { title: "Product not found", robots: { index: false } };
  const p = data.product;
  return pageMeta({ path: `/products/${p.slug}`, title: productTitle(p), description: productDescription(p), image: p.images[0] });
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid gap-12 pt-[calc(var(--nav)+2.5rem)] lg:grid-cols-2" aria-busy>
      <div className="aspect-square animate-pulse lg:aspect-[5/6] rounded-[36px] bg-bone" />
      <div className="space-y-4 pt-6">
        <div className="h-4 w-32 animate-pulse rounded bg-bone" />
        <div className="h-12 w-3/4 animate-pulse rounded bg-bone" />
        <div className="h-6 w-1/2 animate-pulse rounded bg-bone" />
      </div>
    </div>
  );
}

async function ProductDetails({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) notFound();
  const { product: p, related } = data;
  const [categories, settings, reviews, all] = await Promise.all([getCategories(), getSettings(), getReviews(slug), p.components?.length ? getProducts() : []]);
  const category = categories.find((c) => c.slug === p.category);
  const questions = productQuestions(p);
  const use = known(p.dosage);
  const ingredients = p.keyIngredients.filter((i) => known(i.name));

  const facts = [
    ["Brand", p.brand],
    ["Form", p.form],
    ["Sizes", p.variants.map((v) => v.label).join(", ")],
    ["Sanskrit name", p.sanskritName],
    ["Balances", p.doshas.join(", ")],
    ["Shelf life", p.shelfLife],
    ["Storage", p.storage],
    ["Manufacturer", p.manufacturer],
    ["Country of origin", p.countryOfOrigin],
    ["Licence", p.ayushLicense],
    ["Marketed by", [settings.businessName, settings.businessAddress].filter(Boolean).join(", ")],
    ["Customer care", [settings.supportPhone, settings.supportEmail].filter(Boolean).join(" · ")],
    ["Product code", p.variants.map((v) => v.sku).join(", ")],
  ].filter(([, v]) => known(v)); // half-filled details stay off the page

  return (
    <div className="pt-[var(--nav)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          productLd(p, settings, { category: category?.name, reviews }),
          breadcrumbLd([{ name: "Shop", path: "/shop" }, ...(category ? [{ name: category.name, path: categoryPath(category.slug) }] : []), { name: p.name, path: `/products/${p.slug}` }]),
          ...(questions.length ? [faqLd(questions)] : [])
        )}
      />
      <div className="container-x">
        <nav className="flex flex-wrap gap-1.5 pt-6 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          {category && (
            <>
              <span>›</span>
              <Link href={categoryPath(category.slug)} className="hover:text-ink">{category.name}</Link>
            </>
          )}
          <span>›</span>
          <span className="text-ink">{p.name}</span>
        </nav>

        <section className="grid gap-8 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--nav)+1.5rem)] lg:self-start">
            <Gallery images={p.images} name={p.name}>
              {p._id && <EditButton target={{ resource: "products", id: p._id }} label="Edit product, photos & prices" className="absolute right-4 top-4" />}
            </Gallery>
          </div>

          <div>
            <div className="flex flex-wrap gap-1.5">
              {p.isBestseller && <DealTag tone="best" icon="trophy">Best seller</DealTag>}
              {p.isCombo && <DealTag tone="combo" icon="gift">Combo</DealTag>}
              {known(p.form) && !p.isCombo && <DealTag tone="done">{known(p.form)}</DealTag>}
            </div>
            <h1 className="headline mt-4 text-4xl md:text-5xl">{p.name}</h1>
            {known(p.tagline) && <p className="mt-3 text-lg text-muted md:text-xl">{p.tagline}</p>}
            {p.reviewCount > 0 && (
              <a href="#reviews" className="mt-4 flex items-center gap-2 text-sm text-muted hover:text-ink">
                <Stars n={p.rating} />
                <span>
                  <span className="font-semibold text-ink">{p.rating.toFixed(1)}</span> · {p.reviewCount.toLocaleString("en-IN")} {p.reviewCount === 1 ? "review" : "reviews"}
                </span>
              </a>
            )}
            <div className="mt-6 border-t border-line/70 pt-6">
              <ProductSeen product={p} />
              <AddToCart product={p} delivery={settings} />
            </div>
            {p.certifications.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                {p.certifications.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-sm font-medium">
                    <Icon name="check" className="h-4 w-4 text-gold" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {(p.description || p.benefits.length > 0) && (
        <section className="mt-16 bg-bone py-14 md:mt-24 md:py-20">
          <div className={`container-x grid gap-10 ${p.description && p.benefits.length ? "lg:grid-cols-2 lg:gap-16" : ""}`}>
            {p.description && (
              <div>
                <Title>About this product</Title>
                <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-muted">{p.description}</p>
              </div>
            )}
            {p.benefits.length > 0 && (
              <div>
                <Title>Benefits</Title>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {p.benefits.map((b) => (
                    <li key={b} className="flex gap-3 rounded-[20px] bg-paper p-5 leading-snug">
                      <Icon name="leaf" className="h-5 w-5 shrink-0 text-gold" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <div className="container-x space-y-16 pt-16 md:space-y-24 md:pt-24">
        {p.components && p.components.length > 0 && (
          <section>
            <Title>What&apos;s in the combo</Title>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.components.map((c) => {
                const part = all.find((x) => x.slug === c.slug);
                return (
                  <li key={c.sku || c.slug}>
                    <Link href={`/products/${c.slug}`} className="group flex items-center gap-4 rounded-[24px] border border-line/70 p-3 transition-colors hover:border-brand">
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-bone">
                        {part && <Image src={part.images[0]} unoptimized={isUploaded(part.images[0])} alt="" fill sizes="80px" className="object-cover" />}
                      </span>
                      <span>
                        <span className="block font-semibold leading-snug group-hover:underline">{c.name}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {c.quantity} × {c.label}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {(ingredients.length > 0 || use || p.howToUse) && (
          <section className={`grid gap-10 ${ingredients.length > 0 && (use || p.howToUse) ? "lg:grid-cols-[1.2fr_1fr] lg:gap-16" : ""}`}>
            {ingredients.length > 0 && (
              <div>
                <Title>Key ingredients</Title>
                <ul className="mt-5 divide-y divide-line/70 border-y border-line/70">
                  {ingredients.map((i) => (
                    <li key={i.name} className="flex items-center justify-between gap-6 py-4">
                      <div>
                        <p className="font-semibold">{i.name}</p>
                        <p className="mt-0.5 text-sm text-muted">{[known(i.latin.replace(/\s*\((placeholder|to be confirmed)\)/i, "")), known(i.role)].filter(Boolean).join(" · ")}</p>
                      </div>
                      {known(i.amount) && <p className="shrink-0 rounded-full bg-gold-soft px-3 py-1 text-sm font-medium">{i.amount}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(use || p.howToUse) && (
              <div className="self-start rounded-[28px] bg-brand p-7 text-white md:p-9">
                <Icon name="drop" className="h-7 w-7 text-[#c9a45c]" />
                <h2 className="mt-4 text-2xl font-semibold tracking-tight">How to use</h2>
                {use && <p className="mt-4 text-lg font-medium">{use}</p>}
                {p.howToUse && <p className="mt-2 leading-relaxed text-white/75">{p.howToUse}</p>}
              </div>
            )}
          </section>
        )}

        <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <Title>Product details</Title>
            <dl className="mt-5 divide-y divide-line/70 border-y border-line/70 text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="self-start rounded-[28px] bg-gold-soft p-7 md:p-9">
            <Icon name="alert" className="h-7 w-7 text-gold" />
            <h2 className="mt-4 text-2xl font-semibold tracking-tight">Before you use it</h2>
            <ul className="mt-4 space-y-3 leading-relaxed">
              {[...p.precautions, "Not intended to diagnose, treat, cure or prevent any disease. Consult a qualified Ayurvedic practitioner."].map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {questions.length > 0 && (
          <section className="mx-auto max-w-3xl">
            <Title>Frequently asked questions</Title>
            <div className="mt-5 divide-y divide-line/70 border-y border-line/70">
              {questions.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium">
                    {f.q}
                    <span className="text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="pb-5 leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>

      <Reviews product={p} reviews={reviews} />

      {related.length > 0 && (
        <section className="mt-16 bg-bone py-24">
          <div className="container-x">
            <h2 className="headline mb-12 text-3xl md:text-5xl">You may also like.</h2>
            <div className="product-grid lg:grid-cols-4">
              {related.map((r) => (
                <ProductCard key={r.slug} product={r} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => <h2 className="headline text-3xl md:text-4xl">{children}</h2>;
