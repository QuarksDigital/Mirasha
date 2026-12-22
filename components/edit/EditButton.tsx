"use client";

import { useRef, useState } from "react";
import { useEdit } from "./EditProvider";
import { Pencil } from "./AdminBar";
import type { EditTarget } from "./ItemEditor";
import { uploadFile } from "@/lib/upload";
import { toast } from "@/lib/feedback";

/** Small pencil button (edit mode only) that opens the form for one item. */
export function EditButton({ target, label = "Edit", className = "absolute right-3 top-3" }: { target: EditTarget; label?: string; className?: string }) {
  const { editing, openEditor } = useEdit();
  if (!editing) return null;
  return (
    <button
      type="button"
      data-cms-ui
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openEditor(target);
      }}
      className={`${className} z-20 flex items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur transition hover:bg-ink`}
    >
      <Pencil />
      {label}
    </button>
  );
}

/** "+ Add …" tile shown in edit mode at the end of a list. */
export function AddTile({ target, label, className = "" }: { target: EditTarget; label: string; className?: string }) {
  const { editing, openEditor } = useEdit();
  if (!editing) return null;
  return (
    <button
      type="button"
      data-cms-ui
      onClick={() => openEditor(target)}
      className={`flex min-h-40 flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-[#c9a45c] bg-gold-soft/50 p-6 text-sm font-medium text-gold transition hover:bg-gold-soft ${className}`}
    >
      <span className="text-3xl leading-none">+</span>
      {label}
    </button>
  );
}

/** Edit-mode control to replace an image stored as site content (e.g. a section background). */
export function ImageSlotButton({ k, label = "Change image", className = "absolute right-4 top-4" }: { k: string; label?: string; className?: string }) {
  const { editing, change, value } = useEdit();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  if (!editing) return null;
  const hasCustom = Boolean(value<string>(k, ""));
  return (
    <div data-cms-ui className={`${className} z-20 flex gap-2`}>
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="flex items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur hover:bg-ink"
      >
        <Pencil />
        {busy ? "Uploading…" : label}
      </button>
      {hasCustom && (
        <button type="button" onClick={() => change(k, "")} className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-ink shadow-lg">
          Use default
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            change(k, await uploadFile(file));
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
