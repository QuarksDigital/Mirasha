import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopGrid from "@/components/shop/ShopGrid";
import { getCategories, getProducts } from "@/lib/api";
import { breadcrumbLd, collectionLd, jsonLd, pageMeta } from "@/lib/seo";
import { categoryIntro, categoryPath, inCategory } from "@/lib/shop";

export async function generateStaticParams() {
  const categories = await getCategories();
  // Cache Components requires at least one param; the placeholder renders a 404.
  return categories.length ? categories.map((c) => ({ category: c.slug })) : [{ category: "__placeholder__" }];
}

async function find(params: PageProps<"/shop/[category]">["params"]) {
  const { category: slug } = await params;
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const category = categories.find((c) => c.slug === slug);
  return category ? { category, categories, products, inside: products.filter((p) => inCategory(p, slug)) } : null;
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const data = await find(params);
  if (!data) return { title: "Category not found", robots: { index: false } };
  const { category: c, inside } = data;
  return pageMeta({ path: categoryPath(c.slug), title: c.slug === "combos" ? "Wellness combos and value packs" : `${c.name}: Ayurvedic and wellness products`, description: categoryIntro(c, inside), image: inside[0]?.images[0] });
}

export default function CategoryPage({ params }: PageProps<"/shop/[category]">) {
  return (
    <div className="pt-[var(--nav)]">
      <Suspense fallback={<div className="container-x min-h-screen pt-10" aria-busy />}>
        <Shelf params={params} />
      </Suspense>
    </div>
  );
}

async function Shelf({ params }: { params: PageProps<"/shop/[category]">["params"] }) {
  const data = await find(params);
  if (!data) notFound();
  const { category: c, categories, products, inside } = data;
  const path = categoryPath(c.slug);
  const intro = categoryIntro(c, inside);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(collectionLd({ path, name: c.name, description: intro, items: inside.map((p) => ({ name: p.name, path: `/products/${p.slug}` })) }), breadcrumbLd([{ name: "Shop", path: "/shop" }, { name: c.name, path }]))}
      />
      <header className="container-x pb-8 pt-6">
        <nav className="flex gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          <span>›</span>
          <span className="text-ink">{c.name}</span>
        </nav>
        <h1 className="headline mt-4 text-4xl md:text-6xl">{c.name}.</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>
      </header>
      <ShopGrid products={products} categories={categories} category={c.slug} />
    </>
  );
}
