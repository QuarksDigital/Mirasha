"use client";

import { toast } from "@/lib/feedback";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { putJSON } from "@/lib/client-api";
import { refreshSiteContent } from "@/app/actions";
import AdminBar from "./AdminBar";
import ItemEditor, { type EditTarget } from "./ItemEditor";
import { Presence } from "@/components/ui/Motion";

/*
 * Inline site editing for admins.
 *  - Site text: <T k="home.stats.0.value" d="2.4 lakh+" /> shows the saved override (from the
 *    API's /page-content) or the default. In edit mode it's editable in place; edits collect
 *    as "unsaved changes" until the admin presses Save in the admin bar.
 *  - Collections (products, offers, reviews, reels, articles): <EditButton> opens a form that
 *    saves straight to the API.
 * After every save the Next cache is expired (refreshSiteContent) and the page re-renders.
 */

type Content = Record<string, unknown>;

interface EditContextValue {
  isAdmin: boolean;
  editing: boolean;
  setEditing: (on: boolean) => void;
  /** current value for a key: unsaved edit → saved override → default */
  value: <V>(key: string, fallback: V) => V;
  change: (key: string, value: unknown) => void;
  pending: Content;
  /** bumps when edits are discarded/saved, so contentEditable elements re-mount cleanly */
  version: number;
  saving: boolean;
  error: string | null;
  save: () => Promise<void>;
  discard: () => void;
  openEditor: (target: EditTarget) => void;
  /** re-fetch server data after a collection change */
  refresh: () => Promise<void>;
}

const EditContext = createContext<EditContextValue | null>(null);
const STORAGE_KEY = "mirasha-edit-mode";

export function EditProvider({ initialContent, children }: { initialContent: Content; children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [saved, setSaved] = useState<Content>(initialContent);
  const [pending, setPending] = useState<Content>({});
  const [editingRaw, setEditingRaw] = useState(false);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<EditTarget | null>(null);

  // new server data after a refresh
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setSaved(initialContent), [initialContent]);

  useEffect(() => {
    // restore edit mode across navigation/reloads
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(STORAGE_KEY) === "1") setEditingRaw(true);
  }, []);

  const editing = isAdmin && editingRaw;

  useEffect(() => {
    document.documentElement.toggleAttribute("data-editing", editing);
  }, [editing]);

  // warn before leaving with unsaved text edits
  const dirty = Object.keys(pending).length > 0;
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const refresh = useCallback(async () => {
    await refreshSiteContent();
    startTransition(() => router.refresh());
  }, [router]);

  const value = useMemo<EditContextValue>(
    () => ({
      isAdmin,
      editing,
      setEditing: (on) => {
        localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
        setEditingRaw(on);
      },
      value: <V,>(key: string, fallback: V) => (key in pending ? pending[key] : key in saved ? saved[key] : fallback) as V,
      change: (key, v) =>
        setPending((p) => {
          const current = key in saved ? saved[key] : undefined;
          const next = { ...p };
          if (JSON.stringify(v) === JSON.stringify(current)) delete next[key];
          else next[key] = v;
          return next;
        }),
      pending,
      version,
      saving,
      error,
      save: async () => {
        if (!Object.keys(pending).length) return;
        setSaving(true);
        setError(null);
        try {
          const res = await putJSON<{ content: Content }>("/admin/page-content", { changes: pending });
          setSaved(res.content);
          setPending({});
          setVersion((n) => n + 1);
          await refresh();
          toast.success("Changes saved.");
        } catch (e) {
          setError((e as Error).message);
          toast.error((e as Error).message);
        } finally {
          setSaving(false);
        }
      },
      discard: () => {
        setPending({});
        setVersion((n) => n + 1);
      },
      openEditor: setTarget,
      refresh,
    }),
    [isAdmin, editing, pending, saved, version, saving, error, refresh]
  );

  return (
    <EditContext.Provider value={value}>
      {children}
      {isAdmin && <AdminBar />}
      <Presence>{isAdmin && target && <ItemEditor target={target} onClose={() => setTarget(null)} onSaved={refresh} />}</Presence>
    </EditContext.Provider>
  );
}

export function useEdit() {
  const ctx = useContext(EditContext);
  if (!ctx) throw new Error("useEdit must be used inside <EditProvider>");
  return ctx;
}
