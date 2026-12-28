"use client";

import { useEffect, useState } from "react";
import { postJSON } from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import type { CartItem } from "@/lib/types";
import Notice from "@/components/ui/Notice";
import { Expand } from "@/components/ui/Motion";

interface Coupon {
  code: string;
  description: string;
  applicable: boolean;
  reason: string | null;
  saves: number;
}

/** Drop-down with every coupon: what it saves on this order, grayed out with the reason when it can't be used. */
export default function CouponPicker({ items, value, onChange, applied, message }: { items: CartItem[]; value: string; onChange: (code: string) => void; applied: boolean; message?: string | null }) {
  const [open, setOpen] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [typed, setTyped] = useState("");
  const key = items.map((i) => `${i.sku}:${i.quantity}`).join(",");

  useEffect(() => {
    let alive = true;
    postJSON<{ coupons: Coupon[] }>("/cart/coupons", { items: items.map(({ slug, sku, quantity }) => ({ slug, sku, quantity })) })
      .then((r) => alive && setCoupons(r.coupons))
      .catch(() => alive && setCoupons([]));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the lines
  }, [key]);

  const usable = coupons?.filter((c) => c.applicable) ?? [];
  const choose = (code: string) => {
    onChange(code);
    setTyped("");
    setOpen(false);
  };

  return (
    <div className="mt-6 border-t border-line pt-5">
      {value ? (
        <div className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 text-sm ${applied ? "border border-[#b5e2c0] bg-[#ecf9ef] font-medium text-[#0b5a22]" : "bg-white"}`}>
          <span>
            <span className="font-semibold">{value}</span> {applied ? "applied" : ""}
          </span>
          <button type="button" onClick={() => choose("")} className="text-muted hover:text-ink">
            Remove
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="coupon-list" className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3.5 text-left text-sm">
          <span>
            <span className="font-medium">Apply a coupon</span>
            {usable[0] && <span className="block text-xs text-brand">Save up to {formatPrice(usable[0].saves)}</span>}
          </span>
          <span className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
            ▾
          </span>
        </button>
      )}
      {message && <Notice className="mt-2">{message}</Notice>}

      <Expand show={open && !value}>
        <div id="coupon-list" className="mt-2 rounded-2xl border border-line bg-white p-2">
          <ul className="max-h-72 overflow-y-auto" data-lenis-prevent>
            {coupons === null && <li className="p-3 text-sm text-muted">Loading…</li>}
            {coupons?.map((c) => (
              <li key={c.code}>
                <button type="button" disabled={!c.applicable} onClick={() => choose(c.code)} className="flex w-full items-start justify-between gap-3 rounded-xl p-3 text-left text-sm enabled:hover:bg-bone disabled:cursor-not-allowed disabled:opacity-45">
                  <span>
                    <span className="rounded-md border border-dashed border-current px-1.5 py-0.5 text-xs font-semibold tracking-wide">{c.code}</span>
                    <span className="mt-1.5 block text-xs text-muted">{c.applicable ? c.description : c.reason}</span>
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${c.applicable ? "text-brand" : ""}`}>{c.applicable ? `Save ${formatPrice(c.saves)}` : "Not applicable"}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 p-2">
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                if (typed.trim()) choose(typed.trim());
              }}
              aria-label="Coupon code"
              maxLength={60}
              placeholder="Have another code?"
              className="field !h-10 uppercase placeholder:normal-case"
            />
            <button type="button" disabled={!typed.trim()} onClick={() => choose(typed.trim())} className="btn btn-ghost !h-10 !px-4">
              Apply
            </button>
          </div>
        </div>
      </Expand>
    </div>
  );
}
