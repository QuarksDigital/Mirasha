import { T } from "@/components/edit/T";
const ITEMS = [
  { title: "Premium ingredients", body: "Carefully sourced, high quality" },
  { title: "Science-backed", body: "Modern nutrition science" },
  { title: "Lab tested", body: "Quality checked every batch" },
  { title: "Free delivery", body: "On orders over ₹499" },
];

export default function TrustBar() {
  return (
    <section className="border-b border-line/60">
      <div className="container-x container-wide grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4">
        {ITEMS.map((item, i) => (
          <div key={i} className="text-center">
            <T as="p" k={`home.trust.${i}.title`} d={item.title} className="text-[15px] font-semibold" />
            <T as="p" k={`home.trust.${i}.body`} d={item.body} className="mt-1 text-sm text-muted" />
          </div>
        ))}
      </div>
    </section>
  );
}
