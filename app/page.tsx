import Loader from "@/components/layout/Loader";
import Hero from "@/components/hero/Hero";
import TrustBar from "@/components/home/TrustBar";
import Bestsellers from "@/components/home/Bestsellers";
import OffersSection from "@/components/home/OffersSection";
import Spotlight from "@/components/home/Spotlight";
import Concerns from "@/components/home/Concerns";
import Process from "@/components/home/Process";
import Doshas from "@/components/home/Doshas";
import Stats from "@/components/home/Stats";
import TrustedTrails from "@/components/home/TrustedTrails";
import JournalTeaser from "@/components/home/JournalTeaser";
import Newsletter from "@/components/home/Newsletter";
import type { Metadata } from "next";
import OfferPopup from "@/components/home/OfferPopup";
import { getCategories, getProducts, getSettings } from "@/lib/api";
import { jsonLd, organizationLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMeta({
    path: "/",
    title: "Mirasha: Shilajit, Ayurvedic and wellness products online",
    description:
      "Mirasha is a premium Ayurvedic and modern wellness range: Shilajit resin and gummies, multivitamin and magnesium gummies, collagen, vitamin B12, apple cider vinegar tablets, rosemary oil and combos. Delivered across India.",
  }),
};

export default async function Home() {
  const [bestsellers, categories, all, settings] = await Promise.all([
    getProducts({ home: "true", limit: "8" }),
    getCategories(),
    getProducts(),
    getSettings(),
  ]);
  const spotlight = all.find((p) => p.slug === "shilajit-resin") ?? all[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(...organizationLd(settings))} />
      {settings.popup && <OfferPopup popup={settings.popup} />}
      <Loader />
      <Hero />
      <TrustBar freeAbove={settings.freeShippingAbove} />
      <Bestsellers products={bestsellers} />
      <TrustedTrails />
      <OffersSection />
      <Spotlight product={spotlight} />
      <Concerns categories={categories} />
      <Process />
      <Stats />
      <Doshas />
      <JournalTeaser />
      <Newsletter />
    </>
  );
}
