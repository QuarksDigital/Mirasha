"use client";

import { useEffect, useRef, useState } from "react";
import { deleteJSON, getJSON, postJSON, putJSON, shopifyWarning, variantsOf, type ShopifyResult } from "@/lib/client-api";
import { uploadFile } from "@/lib/upload";
import Choices from "@/components/admin/Choices";
import { RESOURCES, type Field } from "@/components/admin/schemas";
import { optionsOf, useCategories, withCurrent } from "@/components/admin/useCategories";
import Notice from "@/components/ui/Notice";
import { ask, toast } from "@/lib/feedback";
import { Fade, Pop } from "@/components/ui/Motion";

export interface EditTarget {
  resource: "products" | "offers" | "testimonials" | "videos" | "posts";
  /** omit to create a new item */
  id?: string;
  /** starting values for a new item */
  preset?: Record<string, unknown>;
}

type Doc = Record<string, unknown> & { _id?: string };

// table-style editors for structured lists, instead of raw JSON
const ROWS: Record<string, { name: string; label: string; type?: "number" | "textarea" }[]> = {
  variants: [
    { name: "label", label: "Size" },
    { name: "price", label: "Price ₹", type: "number" },
    { name: "mrp", label: "MRP ₹", type: "number" },
    { name: "stock", label: "Stock", type: "number" },
    { name: "sku", label: "SKU" },
  ],
  keyIngredients: [
    { name: "name", label: "Ingredient" },
    { name: "latin", label: "Latin name" },
    { name: "amount", label: "Amount" },
    { name: "role", label: "What it does" },
  ],
  faq: [
    { name: "q", label: "Question" },
    { name: "a", label: "Answer", type: "textarea" },
  ],
};
const IMAGE_LIST = new Set(["images"]);
const IMAGE_ONE = new Set(["cover", "poster"]);
// shown up front; everything else sits under "More details"
const PRIMARY: Record<string, string[]> = {
  products: ["name", "tagline", "images", "variants", "description", "benefits", "category", "onHome", "isBestseller", "isFeatured", "isActive"],
  videos: ["url", "title", "poster", "active"],
  posts: ["title", "excerpt", "cover", "category", "published"],
};

const blankRow = (field: string) => Object.fromEntries(ROWS[field].map((c) => [c.name, c.type === "number" ? 0 : ""]));

export default function ItemEditor({ target, onClose, onSaved }: { target: EditTarget; onClose: () => void; onSaved: () => Promise<void> }) {
  const config = RESOURCES[target.resource];
  const [original, setOriginal] = useState<Doc | null>(target.id ? null : { ...config.defaults, ...target.preset });
  const [form, setForm] = useState<Doc | null>(original);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!target.id) return;
    getJSON<{ items: Doc[] }>(`/admin/${target.resource}`)
      .then(({ items }) => {
        const doc = items.find((d) => d._id === target.id);
        if (!doc) throw new Error("This item no longer exists");
        setOriginal(doc);
        setForm(structuredClone(doc));
      })
      .catch((e) => setError((e as Error).message));
  }, [target.id, target.resource]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const set = (name: string, value: unknown) => setForm((f) => ({ ...f!, [name]: value }));

  const submit = async () => {
    if (!form) return;
    setBusy(true);
    setError(null);
    let warning: string | null = null;
    try {
      const missing = config.fields.filter((f) => f.required && (form[f.name] === undefined || form[f.name] === ""));
      if (missing.length) throw new Error(`Please fill in: ${missing.map((f) => f.label).join(", ")}`);
      if (target.id) {
        // send only what changed, so the activity log shows exactly that
        const changed = Object.fromEntries(Object.entries(form).filter(([k, v]) => !["_id", "createdAt", "updatedAt"].includes(k) && JSON.stringify(v) !== JSON.stringify(original?.[k])));
        const stock = target.resource === "products" ? variantsOf(original) : {};
        if (Object.keys(changed).length) warning = shopifyWarning(await putJSON<ShopifyResult>(`/admin/${target.resource}/${target.id}`, { ...changed, ...stock }));
      } else {
        warning = shopifyWarning(await postJSON<ShopifyResult>(`/admin/${target.resource}`, form));
      }
      await onSaved();
      onClose();
      if (warning) toast.warning(warning);
      else toast.success("Saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!target.id || !(await ask({ title: `Delete this ${config.singular}?`, text: "This can't be undone.", yes: "Delete", danger: true }))) return;
    setBusy(true);
    try {
      const warning = shopifyWarning(await deleteJSON<ShopifyResult>(`/admin/${target.resource}/${target.id}`));
      await onSaved();
      onClose();
      if (warning) toast.warning(warning);
      else toast.success("Deleted.");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const primary = PRIMARY[target.resource];
  const fields = config.fields;
  const shown = primary ? fields.filter((f) => primary.includes(f.name)).sort((a, b) => primary.indexOf(a.name) - primary.indexOf(b.name)) : fields;
  const rest = primary ? fields.filter((f) => !primary.includes(f.name)) : [];

  return (
    <Fade className="fixed inset-0 z-[90] flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()} data-cms-ui data-lenis-prevent>
      <Pop className="flex h-full w-full max-w-xl flex-col bg-paper shadow-2xl">
        <div className="flex items-center justify-between border-b border-line/70 px-6 py-4">
          <p className="text-lg font-semibold">
            {target.id ? "Edit" : "Add"} {config.singular}
          </p>
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-muted hover:bg-bone hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          {!form && !error && <p className="text-muted">Loading…</p>}
          {form && (
            <>
              {shown.map((f) => (
                <FieldInput key={f.name} field={f} resource={target.resource} form={form} set={set} />
              ))}
              {rest.length > 0 && (
                <div className="border-t border-line/70 pt-4">
                  <button type="button" onClick={() => setMore((m) => !m)} className="text-sm font-medium text-brand">
                    {more ? "Hide" : "Show"} more details ({rest.length})
                  </button>
                  {more && (
                    <div className="mt-5 space-y-5">
                      {rest.map((f) => (
                        <FieldInput key={f.name} field={f} resource={target.resource} form={form} set={set} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="border-t border-line/70 px-6 py-4">
          {error && <Notice className="mb-3">{error}</Notice>}
          <div className="flex items-center gap-3">
            <button type="button" onClick={submit} disabled={busy || !form} className="btn btn-brand !h-11 disabled:opacity-50">
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={onClose} disabled={busy} className="btn btn-ghost !h-11">
              Cancel
            </button>
            {target.id && (
              <button type="button" onClick={remove} disabled={busy} className="ml-auto text-sm text-red-600 hover:underline">
                Delete
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">Saves straight to the live site. Every change is recorded in the activity log.</p>
        </div>
      </Pop>
    </Fade>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px] outline-none focus:border-brand";

function FieldInput({ field, resource, form, set }: { field: Field; resource: string; form: Doc; set: (name: string, v: unknown) => void }) {
  const categories = useCategories(field.source === "categories");
  const v = form[field.name];
  const label = (
    <span className="mb-1.5 block text-sm font-medium">
      {field.label}
      {field.required && <span className="text-red-600"> *</span>}
      {/* the schema hints describe the raw JSON/text format; the friendly editors don't need them */}
      {field.help && !ROWS[field.name] && !IMAGE_LIST.has(field.name) && !IMAGE_ONE.has(field.name) && <span className="mt-0.5 block text-xs font-normal text-muted">{field.help}</span>}
    </span>
  );

  if (IMAGE_LIST.has(field.name)) {
    return (
      <div>
        {label}
        <ImageList value={(v as string[]) ?? []} onChange={(x) => set(field.name, x)} />
      </div>
    );
  }
  if (IMAGE_ONE.has(field.name)) {
    return (
      <div>
        {label}
        <MediaInput value={(v as string) ?? ""} accept="image/*" onChange={(x) => set(field.name, x)} />
      </div>
    );
  }
  if (resource === "videos" && field.name === "url") {
    return (
      <div>
        <span className="mb-1.5 block text-sm font-medium">
          Reel <span className="text-red-600">*</span>
          <span className="mt-0.5 block text-xs font-normal text-muted">Upload the video file (recommended: plays one at a time and resumes after scrolling), or paste an Instagram / YouTube link.</span>
        </span>
        <MediaInput
          value={(v as string) ?? ""}
          accept="video/mp4,video/webm,video/quicktime"
          uploadLabel="Upload video"
          onChange={(x) => {
            set("url", x);
            set("kind", /instagram\.com/.test(x) ? "instagram" : /youtu\.?be/.test(x) ? "youtube" : "mp4");
          }}
        />
        {v ? <p className="mt-1 text-xs text-muted">Type: {String(form.kind)}</p> : null}
      </div>
    );
  }
  if (ROWS[field.name]) {
    const rows = (Array.isArray(v) ? v : []) as Record<string, unknown>[];
    const cols = ROWS[field.name];
    const update = (i: number, key: string, val: unknown) => set(field.name, rows.map((r, j) => (j === i ? { ...r, [key]: val } : r)));
    return (
      <div>
        {label}
        <div className="space-y-3">
          {rows.map((row, i) => (
            <div key={i} className="relative grid grid-cols-2 gap-2 rounded-xl border border-line/70 bg-bone/60 p-3 sm:grid-cols-3">
              {cols.map((c) => (
                <label key={c.name} className={c.type === "textarea" ? "col-span-full" : ""}>
                  <span className="text-[11px] text-muted">{c.label}</span>
                  {c.type === "textarea" ? (
                    <textarea rows={2} className={inputCls} value={String(row[c.name] ?? "")} onChange={(e) => update(i, c.name, e.target.value)} />
                  ) : (
                    <input
                      className={inputCls}
                      type={c.type === "number" ? "number" : "text"}
                      value={String(row[c.name] ?? "")}
                      onChange={(e) => update(i, c.name, c.type === "number" ? Number(e.target.value) : e.target.value)}
                    />
                  )}
                </label>
              ))}
              <button type="button" onClick={() => set(field.name, rows.filter((_, j) => j !== i))} className="absolute right-2 top-1 text-xs text-red-600" aria-label="Remove row">
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={() => set(field.name, [...rows, blankRow(field.name)])} className="text-sm font-medium text-brand">
            + Add row
          </button>
        </div>
      </div>
    );
  }

  switch (field.type) {
    case "boolean":
      return (
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={Boolean(v)} onChange={(e) => set(field.name, e.target.checked)} />
          <span className="text-sm font-medium">{field.label}</span>
        </label>
      );
    case "textarea":
      return (
        <label className="block">
          {label}
          <textarea rows={5} className={inputCls} value={String(v ?? "")} onChange={(e) => set(field.name, e.target.value)} />
        </label>
      );
    case "number":
      return (
        <label className="block">
          {label}
          <input type="number" step="any" className={inputCls} value={v === undefined || v === null ? "" : String(v)} onChange={(e) => set(field.name, e.target.value === "" ? undefined : Number(e.target.value))} />
        </label>
      );
    case "select":
      return (
        <label className="block">
          {label}
          <select className={inputCls} value={String(v ?? "")} onChange={(e) => set(field.name, e.target.value)}>
            <option value="">-</option>
            {withCurrent(optionsOf(field, categories), v).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    case "choices":
      return (
        <div>
          {label}
          <Choices options={optionsOf(field, categories)} value={v} onChange={(x) => set(field.name, x)} />
        </div>
      );
    case "list":
      return (
        <label className="block">
          {label}
          <span className="-mt-1 mb-1.5 block text-xs text-muted">One per line</span>
          <textarea
            rows={4}
            className={inputCls}
            value={((v as string[]) ?? []).join("\n")}
            onChange={(e) => set(field.name, e.target.value.split("\n").map((s) => s.trim()).filter((s, i, all) => s || i === all.length - 1))}
            onBlur={(e) => set(field.name, e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
          />
        </label>
      );
    case "json":
      return <JsonInput label={label} value={v} onChange={(x) => set(field.name, x)} />;
    default:
      return (
        <label className="block">
          {label}
          <input className={inputCls} value={String(v ?? "")} onChange={(e) => set(field.name, e.target.value)} />
        </label>
      );
  }
}

function JsonInput({ label, value, onChange }: { label: React.ReactNode; value: unknown; onChange: (v: unknown) => void }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? null, null, 2));
  const [bad, setBad] = useState(false);
  return (
    <label className="block">
      {label}
      <textarea
        rows={6}
        className={`${inputCls} font-mono text-xs ${bad ? "border-red-500" : ""}`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          try {
            onChange(JSON.parse(e.target.value));
            setBad(false);
          } catch {
            setBad(true);
          }
        }}
      />
      {bad && <span className="text-xs text-red-600">Not valid JSON yet - this field won&apos;t change until it is.</span>}
    </label>
  );
}

function useUpload(onDone: (urls: string[]) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setBusy(true);
    setError(null);
    try {
      const urls: string[] = [];
      for (const f of files) urls.push(await uploadFile(f));
      if (urls.length) onDone(urls);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, onFile };
}

function MediaInput({ value, onChange, accept, uploadLabel = "Upload image" }: { value: string; onChange: (v: string) => void; accept: string; uploadLabel?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const up = useUpload((urls) => onChange(urls[0]));
  const isVideo = accept.startsWith("video");
  return (
    <div className="space-y-2">
      {value && !isVideo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-32 w-28 rounded-lg border border-line/70 bg-bone object-cover" />
      )}
      {value && isVideo && !/instagram|youtu/.test(value) && <video src={value} className="h-40 rounded-lg bg-ink" controls preload="metadata" />}
      <div className="flex gap-2">
        <input className={inputCls} value={value} placeholder={isVideo ? "https://www.instagram.com/reel/…" : "/products/… or upload"} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => input.current?.click()} disabled={up.busy} className="btn btn-ghost !h-10 shrink-0 whitespace-nowrap">
          {up.busy ? "Uploading…" : uploadLabel}
        </button>
      </div>
      {up.error && <Notice>{up.error}</Notice>}
      <input ref={input} type="file" accept={accept} hidden onChange={up.onFile} />
    </div>
  );
}

function ImageList({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const up = useUpload((urls) => onChange([...value, ...urls]));
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={`${src}-${i}`} className="group relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-32 w-28 rounded-lg border border-line/70 bg-bone object-cover" />
            {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand px-1.5 text-[10px] text-white">Main</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded bg-white/90 px-1.5 text-xs disabled:opacity-30" aria-label="Move left">
                ‹
              </button>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded bg-white/90 px-1.5 text-xs text-red-600">
                Remove
              </button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="rounded bg-white/90 px-1.5 text-xs disabled:opacity-30" aria-label="Move right">
                ›
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => input.current?.click()} disabled={up.busy} className="flex h-32 w-28 flex-col items-center justify-center rounded-lg border-2 border-dashed border-line text-xs text-muted hover:border-brand hover:text-brand">
          <span className="text-2xl">+</span>
          {up.busy ? "Uploading…" : "Add photos"}
        </button>
      </div>
      {up.error && <Notice className="mt-1">{up.error}</Notice>}
      <p className="mt-1 text-xs text-muted">The first photo is the main one. Best size 1000×1200 px.</p>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={up.onFile} />
    </div>
  );
}
