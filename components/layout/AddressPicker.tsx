"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useLenis } from "lenis/react";
import AddressForm from "@/components/account/AddressForm";
import { useAuth, type Address } from "@/components/providers/AuthProvider";
import Icon from "@/components/ui/Icon";
import { chooseDelivery, useDelivery, useKeepTypedAddress, useSaveDelivery } from "@/lib/delivery";
import { toast } from "@/lib/feedback";
import { Fade, Pop, Presence } from "@/components/ui/Motion";

/** "Deliver to ..." in the navbar; opens the saved addresses and the form for a new one. */
export default function AddressPicker({ className = "" }: { className?: string }) {
  const { user } = useAuth();
  const address = useDelivery();
  useKeepTypedAddress();
  const [open, setOpen] = useState(false);
  const who = (address?.name || user?.name || "").split(" ")[0];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`flex min-w-0 items-center gap-1 rounded-lg px-2 md:gap-1.5 py-1 text-left leading-tight transition hover:bg-current/10 ${className}`}>
        <Icon name="pin" className="h-5 w-5 shrink-0" />
        <span className="min-w-0">
          <span className="block truncate text-[11px] opacity-70">{who ? `Deliver to ${who}` : "Deliver to"}</span>
          <span className="block truncate text-[12px] font-semibold md:text-[13px]">{address ? `${address.city} ${address.pincode}` : "Add address"}</span>
        </span>
      </button>
      <Presence>{open && createPortal(<Dialog onClose={() => setOpen(false)} />, document.body)}</Presence>
    </>
  );
}

function Dialog({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const deliverTo = useSaveDelivery();
  const chosen = useDelivery();
  const lenis = useLenis();
  const box = useRef<HTMLDivElement>(null);
  const saved = user?.addresses ?? [];
  const [adding, setAdding] = useState(saved.length === 0);

  useEffect(() => {
    lenis?.stop();
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => {
      lenis?.start();
      before?.focus?.({ preventScroll: true });
    };
  }, [lenis]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save(a: Address) {
    await deliverTo(a);
    toast.success(`Delivering to ${a.city} ${a.pincode}.`);
    onClose();
  }

  return (
    <Fade className="fixed inset-0 z-[85] flex items-end justify-center bg-black/45 sm:items-center sm:p-5" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Pop ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="deliver-title" data-lenis-prevent className="max-h-[88svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-[28px] bg-paper p-6 text-ink shadow-2xl outline-none sm:rounded-[28px] md:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="deliver-title" className="text-xl font-semibold tracking-tight">
            {adding ? "Your delivery address" : "Choose a delivery address"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bone text-muted hover:text-ink">
            ✕
          </button>
        </div>

        {adding ? (
          <div className="mt-5">
            {!user && (
              <p className="mb-5 text-sm text-muted">
                Already have an account?{" "}
                <Link href="/login" onClick={onClose} className="font-medium text-brand hover:underline">
                  Sign in to use your saved addresses ›
                </Link>
              </p>
            )}
            <AddressForm address={!saved.length && chosen ? chosen : undefined} name={user?.name} phone={user?.phone} onSave={save} onCancel={() => (saved.length ? setAdding(false) : onClose())} />
          </div>
        ) : (
          <>
            <div className="mt-5 space-y-2" role="radiogroup" aria-label="Your saved addresses">
              {saved.map((a) => {
                const on = chosen?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      if (a.id) chooseDelivery({ addressId: a.id });
                      toast.success(`Delivering to ${a.city} ${a.pincode}.`);
                      onClose();
                    }}
                    className={`flex w-full gap-3 rounded-2xl border p-4 text-left text-sm ${on ? "border-brand bg-brand-soft" : "border-line hover:border-muted"}`}
                  >
                    <Icon name={/office|work/i.test(a.label ?? "") ? "bag" : "home"} className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                    <span className="min-w-0">
                      <span className="font-semibold">{a.name || user?.name}</span>
                      {a.label && <span className="ml-2 rounded-full bg-bone px-2 py-0.5 text-xs">{a.label}</span>}
                      {a.isDefault && <span className="ml-2 text-xs text-muted">Default</span>}
                      <span className="mt-1 block text-muted">{[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-brand">
              {saved.length < 10 && (
                <button type="button" onClick={() => setAdding(true)} className="hover:underline">
                  + Add a new address
                </button>
              )}
              <Link
                href="/account#addresses"
                onClick={(e) => {
                  onClose();
                  if (window.location.pathname !== "/account") return;
                  // already there: the account page listens for the change of section
                  e.preventDefault();
                  window.location.hash = "addresses";
                  window.scrollTo(0, 0);
                }}
                className="font-medium hover:underline"
              >
                Edit or remove ›
              </Link>
            </div>
          </>
        )}
      </Pop>
    </Fade>
  );
}
