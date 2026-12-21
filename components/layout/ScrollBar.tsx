"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";

const EASE = 0.1; // inertia: share of the remaining distance the ray covers each frame (lower = more glide)
const IDLE_MS = 1200; // phones: fade out this long after scrolling stops

/**
 * The site's own scroll indicator (the browser's scroll bar is hidden in globals.css): a ray of
 * light that grows down from the top of the screen to the reading position, ending in a glowing
 * bulb. At the top of the page the ray is empty; at the bottom it spans the full height. Its length
 * follows the scroll with a little inertia. Drag the bulb or click the path to scroll; wheel, touch
 * and keyboard scrolling work as usual. All updates go straight to the DOM, without re-renders.
 */
export default function ScrollBar() {
  const root = useRef<HTMLDivElement>(null);
  const ray = useRef<HTMLDivElement>(null);
  const bulb = useRef<HTMLSpanElement>(null);
  const shown = useRef(0); // ray length on screen, in px
  const target = useRef(0); // ray length the scroll position asks for
  const frame = useRef(0);
  const dragging = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lenis = useLenis(); // Lenis scrolls the real window; the instance is only used to scroll from a drag or click

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const paint = () => {
      if (ray.current) ray.current.style.height = `${shown.current}px`;
      if (bulb.current) bulb.current.style.transform = `translateY(${shown.current}px)`;
    };
    // glide the ray towards its target length, then stop the loop
    const step = () => {
      const diff = target.current - shown.current;
      if (Math.abs(diff) < 0.3) {
        shown.current = target.current;
        paint();
        frame.current = 0;
        return;
      }
      shown.current += diff * EASE;
      paint();
      frame.current = requestAnimationFrame(step);
    };
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 1) {
        el.setAttribute("data-hidden", "");
        return;
      }
      el.removeAttribute("data-hidden");
      target.current = Math.min(1, Math.max(0, window.scrollY / max)) * el.clientHeight;
      if (dragging.current) {
        shown.current = target.current; // while dragging, the bulb stays under the pointer
        paint();
      } else if (!frame.current) frame.current = requestAnimationFrame(step);
    };
    const onScroll = () => {
      measure();
      // phones: show while scrolling, fade out shortly after
      el.removeAttribute("data-idle");
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => el.setAttribute("data-idle", ""), IDLE_MS);
    };
    // the page grows and shrinks as content, images and pinned sections load in
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    shown.current = target.current; // start in place, no glide on first load
    paint();
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      clearTimeout(idleTimer.current);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);

  /** Scrolls so the tip of the ray sits at this height on the path. */
  const scrollToY = (clientY: number, immediate: boolean) => {
    const el = root.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)) * max;
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1, force: true });
    else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    if (e.target === bulb.current) {
      dragging.current = true;
      root.current?.setAttribute("data-dragging", "");
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      scrollToY(e.clientY, false); // click on the path: glide there
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging.current) scrollToY(e.clientY, true);
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    root.current?.removeAttribute("data-dragging");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div ref={root} className="mscroll" data-hidden="" data-idle="" aria-hidden onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div className="mscroll-rail" />
      <div ref={ray} className="mscroll-ray" />
      <span ref={bulb} className="mscroll-bulb" />
    </div>
  );
}
