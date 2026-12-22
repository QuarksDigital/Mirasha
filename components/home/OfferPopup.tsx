"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CopyCode from "@/components/ui/CopyCode";
import type { Popup } from "@/lib/types";
import { isUploaded } from "@/lib/upload";
import { Fade, Pop, Presence } from "@/components/ui/Motion";

export const SEEN_KEY = "mirasha-popup-seen";
const DAY = 24 * 60 * 60 * 1000;

/** Offer shown on the home page a few seconds after it loads. Set up in the admin panel under "Popup". */
export default function OfferPopup({ popup }: { popup: Popup }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  // a changed offer is a new popup, so people who closed the old one see it
  const id = JSON.stringify([popup.title, popup.text, popup.code, popup.image]);

  useEffect(() => {
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null");
      if (seen?.id === id && popup.repeat !== "always" && (popup.repeat === "once" || Date.now() - seen.at < DAY)) return;
    } catch {}
    // count from when the page is visible, not from behind the loading screen
    let shownAt = 0;
    const t = setInterval(() => {
      if (document.documentElement.classList.contains("is-loading")) return;
      shownAt ||= Date.now();
      if (Date.now() - shownAt < popup.delay * 1000) return;
      clearInterval(t);
      setOpen(true);
    }, 200);
    return () => clearInterval(t);
  }, [id, popup.delay, popup.repeat]);

  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify({ id, at: Date.now() }));
    } catch {}
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, [open, id]);

  return (
    <Presence>
      {open && (
    <Fade className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-5" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <Pop role="dialog" aria-modal="true" aria-labelledby="offer-popup-title" className="relative max-h-[88svh] w-full max-w-md overflow-y-auto rounded-[32px] bg-paper text-center shadow-2xl" data-lenis-prevent>
        <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-muted hover:text-ink">
          ✕
        </button>
        {popup.image && (
          <div className="relative aspect-[16/10] bg-bone">
            <Image src={popup.image} unoptimized={isUploaded(popup.image)} alt="" fill sizes="448px" className="object-cover" />
          </div>
        )}
        <div className="px-7 pb-9 pt-10 md:px-10">
          {popup.eyebrow && <p className="eyebrow">{popup.eyebrow}</p>}
          <h2 id="offer-popup-title" className="headline mt-3 text-4xl">
            {popup.title}
          </h2>
          {popup.text && <p className="mt-3 whitespace-pre-line text-muted">{popup.text}</p>}
          {popup.code && (
            <div className="mt-6">
              <CopyCode code={popup.code} />
            </div>
          )}
          <Link href={popup.link || "/shop"} onClick={() => setOpen(false)} className="btn btn-brand mt-7 w-full">
            {popup.button || "Shop now"}
          </Link>
        </div>
      </Pop>
    </Fade>
      )}
    </Presence>
  );
}
