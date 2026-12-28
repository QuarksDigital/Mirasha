"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getJSON, postJSON, putJSON } from "@/lib/client-api";

export interface Address {
  id?: string;
  label?: string;
  name?: string;
  phone?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface AccountUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  phoneVerified?: boolean;
  altPhone?: string;
  /** YYYY-MM-DD */
  birthday?: string;
  gender?: "" | "female" | "male" | "other";
  offers?: { email: boolean; whatsapp: boolean };
  lastLoginAt?: string;
  addresses?: Address[];
  /** slugs of saved products */
  wishlist?: string[];
  createdAt?: string;
}

export interface Session {
  user: AccountUser | null;
  isAdmin: boolean;
  /** secret admin URL segment - only present for allow-listed admin emails */
  adminPath?: string | null;
}

interface AuthContextValue extends Session {
  loading: boolean;
  login: (email: string, password: string) => Promise<Session>;
  register: (data: { name: string; email: string; phone?: string; password: string; ticket?: string }) => Promise<Session>;
  /** takes over a session the server just answered with (sign-in by code, password reset) */
  accept: (s: Session) => Session;
  logout: () => Promise<void>;
  update: (data: Record<string, unknown>) => Promise<Session>;
  /** adds a delivery address to the account and gives back its id */
  saveAddress: (address: Address) => Promise<string>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SIGNED_OUT: Session = { user: null, isAdmin: false };

// What this browser remembers about the person: the payment page (with their name and address), where to
// deliver, and an item being bought. The next person on a shared computer must not find it.
const PERSONAL = ["mirasha-last-checkout", "mirasha-deliver-to", "mirasha-buy-now", "mirasha-pending-add"];
function forgetPerson() {
  try {
    for (const key of PERSONAL) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch {}
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>(SIGNED_OUT);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setSession(await getJSON<Session>("/auth/me"));
    } catch {
      setSession(SIGNED_OUT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial session check after mount; refresh() only sets state once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const value = useMemo<AuthContextValue>(() => {
    const apply = (s: Session) => {
      setSession(s);
      return s;
    };
    return {
      ...session,
      loading,
      refresh,
      accept: apply,
      login: async (email, password) => apply(await postJSON<Session>("/auth/login", { email, password })),
      register: async (data) => apply(await postJSON<Session>("/auth/register", data)),
      update: async (data) => apply(await putJSON<Session>("/auth/me", data)),
      saveAddress: async (address) => {
        const { addressId, ...s } = await postJSON<Session & { addressId: string }>("/auth/addresses", { address });
        apply(s);
        return addressId;
      },
      logout: async () => {
        await postJSON("/auth/logout", {});
        forgetPerson();
        setSession(SIGNED_OUT);
      },
    };
  }, [session, loading, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
