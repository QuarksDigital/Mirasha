import { T } from "@/components/edit/T";
import { AddTile, EditButton } from "@/components/edit/EditButton";
import Reveal from "@/components/ui/Reveal";
import SectionHead from "@/components/ui/SectionHead";
import { getSettings, getTestimonials, getVideos } from "@/lib/api";
import VideoRail from "./VideoRail";

export default async function TrustedTrails() {
  const [videos, reviews, settings] = await Promise.all([getVideos(), getTestimonials(), getSettings()]);

  return (
    <Reveal as="section" id="trusted-trails" className="scroll-mt-24 py-24 md:py-36">
      {videos.length > 0 ? (
        <div data-reveal>
          <VideoRail
            videos={videos}
            header={
              <>
                <T as="p" k="home.trails.eyebrow" d="Trusted trails" className="eyebrow mb-3" />
                <T as="h2" k="home.trails.title" d="Real people. Real rituals." className="headline block text-4xl md:text-6xl" />
                <T as="p" k="home.trails.subtitle" d="Reels from our community and honest words from customers across India." className="mt-5 text-lg leading-relaxed text-muted md:text-xl" />
              </>
            }
            action={
              settings.instagramUrl ? (
                <a href={settings.instagramUrl} target="_blank" rel="noreferrer" className="link whitespace-nowrap text-[17px]">
                  <T k="home.trails.follow" d="Follow @mirasha.wellness ›" />
                </a>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="container-x container-wide">
          <SectionHead eyebrow={<T k="home.trails.eyebrow" d="Trusted trails" />} title={<T k="home.trails.title" d="Real people. Real rituals." />} subtitle="Honest words from customers across India." />
        </div>
      )}

      <div className="container-x container-wide mt-14 md:mt-16">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r, i) => (
            <figure key={r._id ?? i} data-reveal className="relative flex flex-col rounded-[28px] bg-bone p-7 md:p-9">
              {r._id && <EditButton target={{ resource: "testimonials", id: r._id }} label="Edit review" />}
              <p className="text-sm tracking-widest text-gold" aria-label={`${r.rating ?? 5} out of 5 stars`}>
                {"★".repeat(r.rating ?? 5)}
                <span className="text-line">{"★".repeat(5 - (r.rating ?? 5))}</span>
              </p>
              <blockquote className="mt-5 text-lg leading-snug tracking-tight md:text-xl">“{r.quote}”</blockquote>
              <figcaption className="mt-auto pt-7 text-sm">
                <p className="font-semibold">
                  {r.name}
                  {r.city ? `, ${r.city}` : ""}
                </p>
                {r.product && <p className="mt-0.5 text-muted">{r.product}</p>}
              </figcaption>
            </figure>
          ))}
          <AddTile target={{ resource: "testimonials" }} label="Add review" className="!rounded-[28px]" />
        </div>
      </div>
    </Reveal>
  );
}
