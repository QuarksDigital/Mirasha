"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useAuth, type Address } from "@/components/providers/AuthProvider";

/**
 * Where the shopper wants things delivered: one of the addresses on their account, or the full
 * address they typed before signing in. That one moves to their account as soon as they sign in.
 */
type Stored = { addressId: string } | { typed: Address };

const KEY = "mirasha-deliver-to";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function chooseDelivery(to: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(to));
  } catch {}
  listeners.forEach((l) => l());
}

/** `address` is what to show and use; without an `id` it isn't saved to the account yet. */
export function useDelivery(): Address | null {
  const { user } = useAuth();
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => {
    let to: Partial<{ addressId: string; typed: Address }> | null = null;
    try {
      to = JSON.parse(raw ?? "null");
    } catch {}
    const saved = user?.addresses ?? [];
    const usual = saved.find((a) => a.isDefault) ?? saved[0];
    const typed = to?.typed?.line1 ? to.typed : null;
    return saved.find((a) => a.id && a.id === to?.addressId) ?? usual ?? typed;
  }, [raw, user]);
}

/** Saves an address and delivers there from now on. Signed out, it waits on this device. */
export function useSaveDelivery() {
  const { user, saveAddress } = useAuth();
  return async (a: Address) => chooseDelivery(user ? { addressId: await saveAddress(a) } : { typed: a });
}

let moving = false;

/** Puts an address typed before signing in on the account. Used once, by the navbar. */
export function useKeepTypedAddress() {
  const { user, saveAddress } = useAuth();
  const id = user?._id;
  useEffect(() => {
    if (!id || moving) return;
    let typed: Address | undefined;
    try {
      typed = JSON.parse(read() ?? "null")?.typed;
    } catch {}
    if (!typed?.line1) return;
    moving = true;
    saveAddress(typed)
      .then((addressId) => chooseDelivery({ addressId }))
      .catch(() => {}) // stays on this device and is tried again on the next visit
      .finally(() => {
        moving = false;
      });
  }, [id, saveAddress]);
}
