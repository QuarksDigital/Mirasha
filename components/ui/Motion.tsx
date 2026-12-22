"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

/*
 * Opening and closing, one way for the whole site. Put anything that comes and goes inside
 * <Presence>; it stays on the page until its closing animation has ended. Inside it use
 *   <Pop>    grows out of whatever was pressed to open it, and shrinks back into it
 *   <Fade>   the dimmed background behind a Pop
 *   <Expand> opens downwards in place (a list under a button, a menu, a form)
 */
const IN_MS = 300;
const OUT_MS = 220;
const EASE_IN = "cubic-bezier(0.2, 0.9, 0.25, 1)";
const EASE_OUT = "cubic-bezier(0.4, 0, 0.9, 0.5)";

const Showing = createContext(true);

export function Presence({ children }: { children: React.ReactNode }) {
  const showing = Boolean(children);
  const [kept, setKept] = useState<React.ReactNode>(children);
  if (showing && kept !== children) setKept(children);
  useEffect(() => {
    if (showing) return;
    const t = setTimeout(() => setKept(null), OUT_MS);
    return () => clearTimeout(t);
  }, [showing]);
  const content = showing ? children : kept;
  return content ? <Showing.Provider value={showing}>{content}</Showing.Provider> : null;
}

// The control pressed last: a window opened by it grows from there.
let pressed: { el: Element; at: number } | null = null;
if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("button, a, label, [role=option]");
      if (el) pressed = { el, at: performance.now() };
    },
    true
  );
}

function useMotion(ref: React.RefObject<HTMLDivElement | null>, frames: (el: HTMLDivElement) => Keyframe[]) {
  const showing = useContext(Showing);
  const make = useRef(frames);
  useLayoutEffect(() => {
    make.current = frames;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = make.current(el);
    const run = el.animate(showing ? steps : [...steps].reverse(), { duration: still ? 1 : showing ? IN_MS : OUT_MS, easing: showing ? EASE_IN : EASE_OUT, fill: showing ? "none" : "forwards" });
    run.startTime = document.timeline.currentTime; // a busy page must not hold up the start
    return () => run.cancel();
  }, [ref, showing]);
  return showing;
}

type DivProps = React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement>; [data: `data-${string}`]: unknown };

/** `from` is a CSS selector of the thing it belongs to; without it, the button that was just pressed. */
export function Pop({ from, className = "", ref: outer, ...props }: DivProps & { from?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const origin = useRef<Element | null | undefined>(undefined);
  const showing = useMotion(ref, (el) => {
    if (origin.current === undefined) {
      const named = from ? [...document.querySelectorAll(from)].find((x) => x.getClientRects().length) : null;
      origin.current = named ?? (pressed && performance.now() - pressed.at < 700 ? pressed.el : null);
    }
    const o = origin.current?.isConnected ? origin.current.getBoundingClientRect() : null;
    const box = el.getBoundingClientRect();
    if (o?.width) el.style.transformOrigin = `${o.left + o.width / 2 - box.left}px ${o.top + o.height / 2 - box.top}px`;
    return [
      { opacity: 0, transform: `scale(${o?.width ? 0.15 : 0.9})` },
      { opacity: 1, transform: "scale(1)" },
    ];
  });
  return (
    <div
      {...props}
      ref={(el) => {
        ref.current = el;
        if (typeof outer === "function") outer(el);
        else if (outer) outer.current = el;
      }}
      className={`${className} ${showing ? "" : "pointer-events-none"}`}
    />
  );
}

export function Fade({ className = "", ...props }: DivProps) {
  const ref = useRef<HTMLDivElement>(null);
  const showing = useMotion(ref, () => [{ opacity: 0 }, { opacity: 1 }]);
  return <div {...props} ref={ref} className={`${className} ${showing ? "" : "pointer-events-none"}`} />;
}

function Grow({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const showing = useMotion(ref, (el) => [
    { height: "0px", opacity: 0, overflow: "clip" },
    { height: `${el.scrollHeight}px`, opacity: 1, overflow: "clip" },
  ]);
  return (
    <div ref={ref} className={`${className} ${showing ? "" : "pointer-events-none"}`}>
      {children}
    </div>
  );
}

/** Content that opens downwards from the control above it and folds back up into it. */
export function Expand({ show, className, children }: { show: boolean; className?: string; children: React.ReactNode }) {
  return <Presence>{show && <Grow className={className}>{children}</Grow>}</Presence>;
}
