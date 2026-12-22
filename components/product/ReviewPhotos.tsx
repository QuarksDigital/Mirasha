"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Fade, Pop, Presence } from "@/components/ui/Motion";

/** Small photos of a review; pressing one opens it large. */
export default function ReviewPhotos({ images, by }: { images: string[]; by: string }) {
  const [at, setAt] = useState<number | null>(null);
  if (!images.length) return null;
  return (
    <>
      <ul className="mt-4 flex flex-wrap gap-2">
        {images.map((src, i) => (
          <li key={src}>
            <button type="button" onClick={() => setAt(i)} className="block h-20 w-20 overflow-hidden rounded-xl bg-white" aria-label={`Open photo ${i + 1} from ${by}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the API, can't be optimised */}
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
      <Presence>{at !== null && createPortal(<Large images={images} at={at} by={by} onMove={setAt} onClose={() => setAt(null)} />, document.body)}</Presence>
    </>
  );
}

function Large({ images, at, by, onMove, onClose }: { images: string[]; at: number; by: string; onMove: (i: number) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const move = (d: number) => onMove((at + d + images.length) % images.length);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) onMove((at + d + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, images.length, onMove, onClose]);
  const round = "flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-lg text-white hover:bg-black/80";
  return (
    <Fade className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4" onClick={(e) => e.target === e.currentTarget && onClose()} data-lenis-prevent>
      <Pop role="dialog" aria-modal="true" aria-label={`Photo ${at + 1} of ${images.length} from ${by}`} className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[at]} alt={`Photo from ${by}`} className="max-h-[86svh] max-w-full rounded-2xl object-contain" />
        <button ref={close} type="button" onClick={onClose} aria-label="Close" className={`absolute right-2 top-2 ${round}`}>
          ✕
        </button>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className={`absolute left-2 top-1/2 -translate-y-1/2 ${round}`}>
              ‹
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next photo" className={`absolute right-2 top-1/2 -translate-y-1/2 ${round}`}>
              ›
            </button>
          </>
        )}
      </Pop>
    </Fade>
  );
}
