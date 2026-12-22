import { T } from "@/components/edit/T";
import Reveal from "@/components/ui/Reveal";
import SectionHead from "@/components/ui/SectionHead";

// Placeholder copy based on the brand's positioning - confirm specifics with the client.
const STEPS = [
  {
    title: "Premium ingredients.",
    body: "From Himalayan Shilajit to sea buckthorn and moringa, every ingredient is chosen for quality and purity.",
  },
  {
    title: "Science-backed formulations.",
    body: "Traditional Ayurvedic wisdom meets modern nutrition science, in formats that fit everyday life.",
  },
  {
    title: "Quality checked.",
    body: "Products are tested for quality and safety before they leave the facility.",
  },
  {
    title: "Delivered to your door.",
    body: "Sealed, protective packaging and fast delivery across India.",
  },
];

export default function Process() {
  return (
    <Reveal as="section" id="process" className="scroll-mt-24 py-24 md:py-36">
      <div className="container-x container-wide">
        <SectionHead
          center
          eyebrow={<T k="home.process.eyebrow" d="Our promise" />}
          title={<T k="home.process.title" d="Nature. Science. Wellness." />}
          subtitle={<T k="home.process.subtitle" d="The same care goes into every product in the Mirasha range." />}
        />
        <ol className="grid gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {STEPS.map((s, i) => (
            <li key={i} data-reveal>
              <span className="text-sm font-semibold text-gold">0{i + 1}</span>
              <div className="mt-4 h-px bg-line" />
              <T as="h3" k={`home.process.${i}.title`} d={s.title} className="mt-6 block text-xl font-semibold tracking-tight" />
              <T as="p" k={`home.process.${i}.body`} d={s.body} className="mt-3 leading-relaxed text-muted" />
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}
