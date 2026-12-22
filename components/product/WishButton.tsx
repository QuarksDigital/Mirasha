"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { toast } from "@/lib/feedback";

/** Heart that saves a product to the account's wishlist. */
export default function WishButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { user, update } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const saved = Boolean(user?.wishlist?.includes(slug));

  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from your wishlist` : `Save ${name} to your wishlist`}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        const list = user.wishlist ?? [];
        setBusy(true);
        try {
          await update({ wishlist: saved ? list.filter((s) => s !== slug) : [...list, slug] });
          if (saved) toast.info(`${name} removed from your saved items.`);
          else toast.success(`${name} saved for later.`);
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white/90 transition-colors hover:border-brand ${saved ? "text-brand" : "text-muted"} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
      </svg>
    </button>
  );
}
