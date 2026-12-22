"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "lenis/react";
import { progress, subscribe } from "@/lib/preload";
import Logo from "./Logo";

const USUAL_MS = 3000; // how long the bottle usually takes; only sets the pace of the bar
const GIVE_UP_MS = 20000; // something is wrong: open the page without waiting any longer

// Only the first view of the home page needs it; coming back from another page must not wait again.
let shown = false;

/** Covers the home page until the 3D bottle has drawn its first frame. Nothing else is worth waiting for. */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(shown);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useLayoutEffect(() => {
    if (shown) return;
    // Always start from the top: the hero is scroll-driven and should play from its start.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.documentElement.classList.add("is-loading");
    gsap.timeline().fromTo(bar.current, { scaleX: 0 }, { scaleX: 0.8, duration: USUAL_MS / 1000, ease: "power2.out" }).to(bar.current, { scaleX: 0.97, duration: GIVE_UP_MS / 1000, ease: "power2.out" });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      shown = true;
      gsap.killTweensOf(bar.current);
      document.documentElement.classList.remove("is-loading");
      window.scrollTo(0, 0);
      lenisRef.current?.start();
      gsap
        .timeline()
        .to(bar.current, { scaleX: 1, duration: 0.15 })
        .to(root.current, { autoAlpha: 0, duration: 0.35, ease: "power1.out" }, 0.05)
        .add(() => {
          ScrollTrigger.refresh();
          setGone(true);
        });
    };
    const check = () => progress() === 1 && finish();
    const unsubscribe = subscribe(check);
    // counted from when the page was opened, not from when this code arrived
    const failsafe = setTimeout(finish, Math.max(300, GIVE_UP_MS - performance.now()));
    check();
    return () => {
      unsubscribe();
      clearTimeout(failsafe);
      document.documentElement.classList.remove("is-loading");
    };
  }, []);

  // Hold Lenis while the loader is up.
  useLayoutEffect(() => {
    if (!gone && !shown) lenis?.stop();
  }, [lenis, gone]);

  if (gone) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[100] bg-black" role="status" aria-label="Loading">
      <div className="flex h-full flex-col items-center justify-center gap-4 text-[#c9a45c]">
        <Logo height={56} className="animate-pulse" />
        <p className="tagline text-lg text-[#c9a45c]/80">The Art of Inner Harmony</p>
        <div className="mt-4 h-0.5 w-40 overflow-hidden rounded-full bg-white/10">
          <div ref={bar} className="h-full origin-left scale-x-0 bg-[#c9a45c]" />
        </div>
      </div>
    </div>
  );
}
