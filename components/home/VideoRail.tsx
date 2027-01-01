"use client";

import { AddTile, EditButton } from "@/components/edit/EditButton";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Video } from "@/lib/types";

/*
 * Reel playback rules
 *  - Only one reel plays at a time: starting one stops the one that was playing.
 *  - When the rail scrolls out of view the playing reel pauses; when it comes back it
 *    resumes from the same spot.
 *
 * Uploaded / .mp4 reels are native <video> elements, so all of this works exactly.
 * YouTube embeds are driven through their postMessage API (pause/resume keeps the position).
 * Instagram's embed player exposes no playback API at all, so an Instagram reel can only be
 * stopped by reloading its frame - it restarts rather than resuming. Upload the reel as a
 * video file (edit mode → "Add reel") for the full behaviour.
 */

// Instagram's embed player wraps the reel in its own header (avatar, name) and footer
// (likes, caption), and shows a 9:16 reel pillarboxed inside a 4:5 box under the header.
// So the player is rendered at a fixed IG_W and scaled so only the video shows.
const IG_W = 400;
const IG_HEADER = 54;
const IG_ZOOM = 1 / (1.25 * (9 / 16)); // ≈ 1.4222
const IG_FOOTER = 260;

const reelId = (v: Video, i: number) => v._id ?? `${i}:${v.url}`;

function embedSrc(v: Video) {
  if (v.kind === "instagram") {
    const m = v.url.match(/instagram\.com\/(?:[^/]+\/)?(reel|p|tv)\/([^/?#]+)/);
    return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed/` : null;
  }
  if (v.kind === "youtube") {
    const m = v.url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1` : null;
  }
  return null;
}

interface CardProps {
  video: Video;
  id: string;
  /** this reel is the selected one and the rail is on screen */
  playing: boolean;
  /** this reel is the selected one (it may be paused because the rail is off screen) */
  selected: boolean;
  onSelect: (id: string | null) => void;
  overlay?: React.ReactNode;
}

function Mp4Reel({ video, id, playing, selected, onSelect }: CardProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (playing) {
      el.play().catch(() => {
        // autoplay with sound refused (no user gesture yet) - fall back to muted playback
        el.muted = true;
        setMuted(true);
        el.play().catch(() => onSelect(null));
      });
    } else {
      el.pause(); // keeps currentTime, so resuming continues from here
    }
  }, [playing, onSelect]);

  return (
    <>
      <video
        ref={ref}
        // iPhones show a black box until the first play unless a moment is named
        src={video.poster || video.url.includes("#") ? video.url : `${video.url}#t=0.001`}
        poster={video.poster}
        playsInline
        loop={false}
        muted={muted}
        preload="metadata"
        onEnded={() => onSelect(null)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        className="h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={() => onSelect(selected ? null : id)}
        aria-label={playing ? "Pause reel" : "Play reel"}
        className="absolute inset-0 flex items-center justify-center"
      >
        {!playing && (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/85 text-ink shadow-lg backdrop-blur transition group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden>
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          </span>
        )}
      </button>
      {selected && (
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? "Unmute" : "Mute"}
          className="absolute bottom-4 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
            {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
          </svg>
        </button>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/20">
        <div className="h-full bg-white/90" style={{ width: `${progress * 100}%` }} />
      </div>
    </>
  );
}

function EmbedReel({ video, id, playing, selected }: CardProps) {
  const src = embedSrc(video);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  // bumping this reloads the iframe - the only way to stop an Instagram embed
  const [generation, setGeneration] = useState(0);
  const wasPlaying = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el || video.kind !== "instagram") return;
    const ro = new ResizeObserver(([entry]) => setScale((entry.contentRect.width * IG_ZOOM) / IG_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, [video.kind]);

  useEffect(() => {
    if (video.kind === "youtube") {
      // pause keeps the position; play resumes from it (only once the user has started it)
      if (wasPlaying.current || playing) {
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: playing ? "playVideo" : "pauseVideo", args: "" }), "*");
      }
    } else if (!playing && wasPlaying.current) {
      // Instagram: no pause API - reload the frame so it stops (and its sound with it)
      setGeneration((g) => g + 1);
    }
    wasPlaying.current = playing;
  }, [playing, video.kind]);

  if (!src) return null;
  return (
    <div ref={box} className="absolute inset-0">
      <iframe
        key={generation}
        ref={frame}
        data-reel={id}
        data-selected={selected || undefined}
        src={src}
        title={video.title ?? "Mirasha video"}
        loading="lazy"
        scrolling="no"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        className="absolute border-0"
        style={
          video.kind === "instagram"
            ? {
                width: IG_W,
                height: IG_HEADER + IG_W * 1.25 + IG_FOOTER,
                left: `${(-(IG_ZOOM - 1) / 2) * 100}%`,
                top: -(IG_HEADER + 1) * scale,
                transform: `scale(${scale})`,
                transformOrigin: "0 0",
                visibility: scale ? "visible" : "hidden",
              }
            : { top: 0, left: 0, width: "100%", height: "100%" }
        }
      />
    </div>
  );
}

function VideoCard(props: CardProps) {
  return (
    <figure className="group relative aspect-[9/16] w-full snap-start overflow-hidden rounded-[20px] bg-ink">
      {props.video.kind === "mp4" ? <Mp4Reel {...props} /> : <EmbedReel {...props} />}
      {props.overlay}
    </figure>
  );
}

const Arrow = ({ dir, disabled, onClick }: { dir: -1 | 1; disabled: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={dir < 0 ? "Previous videos" : "Next videos"}
    className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-ink disabled:opacity-30 disabled:hover:border-line"
  >
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  </button>
);

/** Horizontal reel row: snap scrolling, one reel playing at a time, pauses off screen. */
export default function VideoRail({
  videos,
  header,
  action,
}: {
  videos: Video[];
  header: React.ReactNode;
  action?: React.ReactNode;
}) {
  const section = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false, scrollable: false });
  const [active, setActive] = useState<string | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const select = useCallback((id: string | null) => setActive(id), []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const update = () =>
      setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4, scrollable: el.scrollWidth > el.clientWidth + 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [videos.length]);

  // pause when the reels scroll out of view (or the tab is hidden), resume when back
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting && entry.intersectionRatio >= 0.35), { threshold: [0, 0.35, 0.6, 1] });
    io.observe(el);
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // A click inside an embedded player never reaches this page; the window loses focus to the
  // iframe instead. Use that to learn which embed was started, then hand focus back so the
  // next click into a different embed is detected too.
  useEffect(() => {
    const onBlur = () =>
      setTimeout(() => {
        const f = document.activeElement;
        if (f instanceof HTMLIFrameElement && f.dataset.reel && section.current?.contains(f)) {
          setActive(f.dataset.reel);
          f.blur();
        }
      }, 0);
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  const step = (dir: -1 | 1) => {
    const el = rail.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const perView = Math.max(1, Math.floor(el.clientWidth / (card.offsetWidth + gap)));
    el.scrollBy({ left: dir * perView * (card.offsetWidth + gap), behavior: "smooth" });
  };

  const live = onScreen && pageVisible;

  return (
    <div ref={section}>
      <div className="container-x container-wide mb-8 flex flex-col gap-6 md:mb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">{header}</div>
        {/* wraps on narrow phones so the action link and the arrows never push the page sideways */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:shrink-0 lg:flex-nowrap lg:justify-end">
          {action}
          {edge.scrollable && (
            <div className="ml-auto flex shrink-0 gap-2 lg:ml-0">
              <Arrow dir={-1} disabled={edge.start} onClick={() => step(-1)} />
              <Arrow dir={1} disabled={edge.end} onClick={() => step(1)} />
            </div>
          )}
        </div>
      </div>
      <div className="container-x container-wide">
        <div
          ref={rail}
          className="grid snap-x snap-mandatory auto-cols-[calc((100%-12px)/2)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:auto-cols-[calc((100%-32px)/3)] md:gap-4 xl:auto-cols-[calc((100%-80px)/5)] xl:gap-5 [&::-webkit-scrollbar]:hidden"
        >
          {videos.map((v, i) => {
            const id = reelId(v, i);
            return (
              <VideoCard
                key={id}
                id={id}
                video={v}
                selected={active === id}
                playing={active === id && live}
                onSelect={select}
                overlay={v._id ? <EditButton target={{ resource: "videos", id: v._id }} label="Edit reel" /> : undefined}
              />
            );
          })}
          <AddTile target={{ resource: "videos", preset: { kind: "mp4", url: "", order: videos.length + 1 } }} label="Add reel" className="aspect-[9/16] !rounded-[20px]" />
        </div>
      </div>
    </div>
  );
}
