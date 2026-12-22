"use client";

import { useState } from "react";

export default function ShareButton({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Share ${name}`}
      onClick={async () => {
        const url = window.location.origin + window.location.pathname;
        try {
          if (navigator.share) return await navigator.share({ title: name, url });
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          // closed the share sheet
        }
      }}
      className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-line px-4 text-sm text-muted hover:border-brand hover:text-brand"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6" />
      </svg>
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
