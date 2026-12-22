import { T } from "@/components/edit/T";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import SectionHead from "@/components/ui/SectionHead";

const DOSHAS = [
  {
    name: "Vata",
    elements: "Air and space",
    qualities: "Light, dry, cold, mobile",
    imbalance: "Anxiety, poor sleep, dry skin, irregular digestion.",
    picks: [
      { slug: "shilajit-resin", name: "Shilajit Resin" },
      { slug: "magnesium-gummies", name: "Magnesium Gummies" },
    ],
    accent: "text-brand",
    tint: "bg-brand-soft",
  },
  {
    name: "Pitta",
    elements: "Fire and water",
    qualities: "Hot, sharp, oily, intense",
    imbalance: "Acidity, irritability, skin rashes, inflammation.",
    picks: [
      { slug: "sea-buckthorn-juice", name: "Sea Buckthorn" },
      { slug: "collagen-capsules", name: "Collagen" },
    ],
    accent: "text-gold",
    tint: "bg-gold-soft",
  },
  {
    name: "Kapha",
    elements: "Earth and water",
    qualities: "Heavy, slow, stable, cool",
    imbalance: "Sluggishness, weight gain, congestion.",
    picks: [
      { slug: "apple-cider-vinegar-tablets", name: "Apple Cider" },
      { slug: "acv-moringa-tablets", name: "ACV Moringa" },
    ],
    accent: "text-ink",
    tint: "bg-bone",
  },
];

export default function Doshas() {
  return (
    <Reveal as="section" id="doshas" className="scroll-mt-24 py-24 md:py-36">
      <div className="container-x container-wide">
        <SectionHead
          center
          eyebrow={<T k="home.doshas.eyebrow" d="The three doshas" />}
          title={<T k="home.doshas.title" d="Made for your constitution." />}
          subtitle={<T k="home.doshas.subtitle" d="Ayurveda treats the person, not just the symptom. Every body is a unique balance of three energies." />}
        />
        <div className="grid gap-5 lg:grid-cols-3">
          {DOSHAS.map((d) => (
            <div key={d.name} data-reveal className={`${d.tint} flex flex-col rounded-[28px] p-8 md:p-10`}>
              <T as="p" k={`home.doshas.${d.name}.elements`} d={d.elements} className="text-sm text-muted" />
              <T as="h3" k={`home.doshas.${d.name}.name`} d={d.name} className={`headline mt-2 text-5xl ${d.accent}`} />
              <T as="p" k={`home.doshas.${d.name}.qualities`} d={d.qualities} className="mt-6 text-sm font-medium" />
              <T as="p" k={`home.doshas.${d.name}.imbalance`} d={`When out of balance: ${d.imbalance}`} className="mt-2 leading-relaxed text-muted" />
              <div className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-black/10 pt-6">
                {d.picks.map((p) => (
                  <Link key={p.slug} href={`/products/${p.slug}`} className="link text-[15px]">
                    <T k={`home.doshas.${d.name}.pick.${p.slug}`} d={`${p.name} ›`} />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  );
}
