import { T } from "@/components/edit/T";
import { formatPrice } from "@/lib/format";

/** `freeAbove` comes from the admin settings, so this line always matches what the cart charges. */
export default function TrustBar({ freeAbove = 799 }: { freeAbove?: number }) {
  const items = [
    { title: "Premium ingredients", body: "Carefully sourced, high quality" },
    { title: "Science-backed", body: "Modern nutrition science" },
    { title: "Lab tested", body: "Quality checked every batch" },
    { title: "Free delivery", body: `On orders over ${formatPrice(freeAbove)}` },
  ];
  return (
    <section className="border-b border-line/60">
      <div className="container-x container-wide grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4">
        {items.map((item, i) => (
          <div key={i} className="text-center">
            <T as="p" k={`home.trust.${i}.title`} d={item.title} className="text-[15px] font-semibold" />
            <T as="p" k={`home.trust.${i}.body`} d={item.body} className="mt-1 text-sm text-muted" />
          </div>
        ))}
      </div>
    </section>
  );
}
