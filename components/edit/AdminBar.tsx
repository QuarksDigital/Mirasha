"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useEdit } from "./EditProvider";
import { ask } from "@/lib/feedback";

type Health = { ok: boolean; store?: string } | null;

/** Floating bar shown only to admins: edit mode, unsaved changes, backend status. */
export default function AdminBar() {
  const { editing, setEditing, pending, save, discard, saving, error } = useEdit();
  const { adminPath } = useAuth();
  const [health, setHealth] = useState<Health>(null);
  const count = Object.keys(pending).length;

  useEffect(() => {
    let stop = false;
    const check = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        const data = res.ok ? await res.json() : { ok: false };
        if (!stop) setHealth(data);
      } catch {
        if (!stop) setHealth({ ok: false });
      }
    };
    check();
    const t = setInterval(check, 30000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, []);

  const status = health === null ? "Checking…" : health.ok ? `Backend online · ${health.store === "mongodb" ? "MongoDB" : "local file store"}` : "Backend offline - changes can't be saved";

  return (
    <div className="admin-bar fixed bottom-5 left-5 z-[71] flex max-w-[calc(100vw-6.5rem)] flex-wrap items-center gap-2 rounded-full border border-white/10 bg-ink/95 py-1.5 pl-3 pr-1.5 text-sm text-white shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur md:bottom-7 md:left-7" data-cms-ui>
      <span className="flex items-center gap-2" title={status}>
        <span className={`h-2 w-2 rounded-full ${health === null ? "bg-white/40" : health.ok ? (health.store === "mongodb" ? "bg-emerald-400" : "bg-amber-400") : "bg-red-500"}`} aria-hidden />
        <span className="sr-only">{status}</span>
      </span>
      <button
        type="button"
        onClick={async () => {
          if (editing && count && !(await ask({ title: "Turn off edit mode?", text: `${count} unsaved change${count === 1 ? "" : "s"} will stay pending.`, yes: "Turn off" }))) return;
          setEditing(!editing);
        }}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition ${editing ? "bg-[#c9a45c] text-ink" : "bg-white/10 hover:bg-white/20"}`}
        aria-pressed={editing}
      >
        <Pencil />
        {editing ? "Editing" : "Edit site"}
      </button>
      {editing && count > 0 && (
        <>
          <span className="px-1 text-white/70">{count} unsaved</span>
          <button type="button" onClick={discard} disabled={saving} className="rounded-full px-3 py-1.5 text-white/80 hover:bg-white/10">
            Discard
          </button>
          <button type="button" onClick={save} disabled={saving || health?.ok === false} className="rounded-full bg-emerald-500 px-4 py-1.5 font-semibold text-ink transition hover:bg-emerald-400 disabled:opacity-50">
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      )}
      {adminPath && (
        <a href={`/${adminPath}?tab=activity`} className="rounded-full px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white">
          Activity log
        </a>
      )}
      {error && <span className="w-full px-2 pb-1 text-xs text-red-300">{error}</span>}
      {health && !health.ok && editing && <span className="w-full px-2 pb-1 text-xs text-red-300">{status}</span>}
    </div>
  );
}

export function Pencil({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}
