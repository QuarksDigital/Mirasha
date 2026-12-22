"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EMPTY, feedback, type Question } from "@/lib/feedback";
import { TONES, ToneMark } from "./Notice";
import { Fade, Pop, Presence } from "@/components/ui/Motion";

/** Draws the site's toasts, its "are you sure?" box and the messages under fields that need fixing. */
export default function Feedback() {
  const { toasts, question } = useSyncExternalStore(feedback.subscribe, feedback.get, () => EMPTY);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-4 top-4 z-[120] flex flex-col items-center gap-2 sm:left-auto sm:right-5 sm:top-5 sm:w-[360px] sm:items-stretch" aria-live="polite" data-cms-ui>
        {toasts.map((t) => (
          <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className={`${t.leaving ? "toast-out" : "toast-in"} pointer-events-auto flex w-full items-start gap-3 rounded-2xl border p-4 text-sm font-medium leading-snug shadow-[0_12px_40px_rgba(0,0,0,0.18)] ${TONES[t.tone].box}`}>
            <ToneMark tone={t.tone} />
            <p className="min-w-0 flex-1 break-words">{t.text}</p>
            <button type="button" onClick={() => feedback.dismiss(t.id)} aria-label="Dismiss" className="-m-1 p-1 leading-none opacity-60 hover:opacity-100">
              ✕
            </button>
          </div>
        ))}
      </div>
      <Presence>{question && <Ask key={question.title} q={question} />}</Presence>
      <FieldHint />
    </>
  );
}

function Ask({ q }: { q: Question }) {
  const no = useRef<HTMLButtonElement>(null);
  const yes = useRef<HTMLButtonElement>(null);
  const { answer } = q;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    no.current?.focus();
    // first in line, so Escape closes this box and not the editor behind it
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        answer(false);
      } else if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === no.current ? yes : no).current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      before?.focus?.({ preventScroll: true });
    };
  }, [answer]);

  return (
    <Fade className="fixed inset-0 z-[115] flex items-center justify-center bg-black/50 p-5" onClick={(e) => e.target === e.currentTarget && answer(false)} data-lenis-prevent data-cms-ui>
      <Pop role="alertdialog" aria-modal="true" aria-labelledby="ask-title" aria-describedby={q.text ? "ask-text" : undefined} className="w-full max-w-sm rounded-[28px] bg-white p-7 text-center text-ink shadow-2xl">
        <ToneMark tone={q.danger ? "error" : "warning"} className="mx-auto h-12 w-12" />
        <h2 id="ask-title" className="mt-4 text-xl font-semibold tracking-tight">
          {q.title}
        </h2>
        {q.text && (
          <p id="ask-text" className="mt-2 text-sm leading-relaxed text-muted">
            {q.text}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button ref={no} type="button" onClick={() => answer(false)} className="btn btn-ghost !h-11 !px-3">
            {q.no}
          </button>
          <button ref={yes} type="button" onClick={() => answer(true)} className={`btn !h-11 !px-3 text-white ${q.danger ? "bg-[#d92d2d] hover:bg-[#b92222]" : "bg-brand hover:opacity-90"}`}>
            {q.yes}
          </button>
        </div>
      </Pop>
    </Fade>
  );
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function problemOf(el: Control): string {
  const v = el.validity;
  if (v.valueMissing) {
    if (el instanceof HTMLSelectElement) return "Please choose one.";
    return el.type === "checkbox" ? "Please tick this box to continue." : "Please fill this in.";
  }
  if (v.typeMismatch && el.type === "email") return "Please enter a full email address, like name@example.com.";
  if (v.patternMismatch) return el.title ? `Please enter a ${el.title.replace(/^./, (c) => c.toLowerCase())}.` : "Please check the format.";
  if (v.tooShort) return `Please use at least ${(el as HTMLInputElement).minLength} characters.`;
  return el.validationMessage;
}

/** Replaces the browser's own "Please fill out this field" bubble, in every form of the site. */
function FieldHint() {
  const [hint, setHint] = useState<{ text: string; top: number; left: number } | null>(null);
  useEffect(() => {
    let el: Control | null = null;
    let queued = false;
    const place = () => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!el.isConnected || (!r.width && !r.height)) return clear();
      setHint({ text: problemOf(el), top: r.bottom + 8, left: Math.max(12, Math.min(r.left, window.innerWidth - 292)) });
    };
    const clear = () => {
      el = null;
      setHint(null);
    };
    const onInvalid = (e: Event) => {
      e.preventDefault();
      const field = e.target as Control;
      field.setAttribute("aria-invalid", "true");
      if (queued) return; // the browser reports every bad field; talk about the first
      queued = true;
      el = field;
      setTimeout(() => (queued = false));
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: "center" });
      requestAnimationFrame(place);
    };
    const onInput = (e: Event) => {
      const field = e.target as Control;
      if (!field.getAttribute?.("aria-invalid") || !field.validity) return;
      if (field.validity.valid) field.removeAttribute("aria-invalid");
      if (field === el) {
        if (field.validity.valid) clear();
        else place();
      }
    };
    const onBlur = (e: Event) => e.target === el && clear();
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    document.addEventListener("focusout", onBlur);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
      document.removeEventListener("focusout", onBlur);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, []);
  if (!hint) return null;
  return (
    <div role="alert" style={{ top: hint.top, left: hint.left }} className="toast-in pointer-events-none fixed z-[118] origin-top-left flex max-w-[280px] items-start gap-2 rounded-xl border border-[#f5c2c2] bg-[#fdeeee] px-3 py-2.5 text-sm font-medium leading-snug text-[#a01212] shadow-xl">
      <ToneMark tone="error" className="h-[18px] w-[18px]" />
      {hint.text}
    </div>
  );
}
