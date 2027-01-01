"use client";

import Icon from "@/components/ui/Icon";
import { toast } from "@/lib/feedback";

export default function ShareButton({ name }: { name: string }) {
  return (
    <button
      type="button"
      aria-label={`Share ${name}`}
      title="Share"
      onClick={async () => {
        const url = window.location.origin + window.location.pathname;
        try {
          if (navigator.share) return await navigator.share({ title: name, url });
          await navigator.clipboard.writeText(url);
          toast.success("Link copied.");
        } catch {
          // closed the share sheet
        }
      }}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-brand hover:text-brand"
    >
      <Icon name="share" />
    </button>
  );
}
