"use client";

import Reveal from "@/components/ui/Reveal";
import { T, useContentValue } from "@/components/edit/T";
import { ImageSlotButton } from "@/components/edit/EditButton";

// Placeholder figures - replace with the client's real numbers (editable in edit mode).
const STATS = [
  { value: "2.4 lakh+", label: "orders delivered" },
  { value: "4.6", label: "average rating" },
  { value: "120+", label: "tests per batch" },
  { value: "19,000", label: "pincodes served" },
];

const DEFAULT_POSTER = "/brand/stats-poster.svg";

export default function Stats() {
  // admins can replace the poster with a photo; it's always darkened so the text stays readable
  const poster = useContentValue<string>("home.stats.background", "") || DEFAULT_POSTER;

  return (
    <Reveal as="section" className="relative isolate overflow-hidden bg-[#0f2a1e] py-24 text-white md:py-32">
      <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url("${poster}")` }} />
      {/* darkening + green tint over any poster */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(8,26,18,0.72)_0%,rgba(12,38,26,0.6)_50%,rgba(8,26,18,0.78)_100%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(5,16,11,0.55)_100%)]" />
      <ImageSlotButton k="home.stats.background" label="Change background" />

      <div className="container-x container-wide grid grid-cols-2 gap-y-14 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <div key={i} data-reveal className="text-center">
            <T as="p" k={`home.stats.${i}.value`} d={s.value} className="headline text-4xl text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] md:text-6xl" />
            <T as="p" k={`home.stats.${i}.label`} d={s.label} className="mt-2 text-[#e8dcc0]/85" />
          </div>
        ))}
      </div>
    </Reveal>
  );
}
