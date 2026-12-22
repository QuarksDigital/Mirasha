"use client";

import { useEffect, useState } from "react";
import Field from "@/components/ui/Field";
import { SEEN_KEY } from "@/components/home/OfferPopup";
import { getJSON, putJSON } from "@/lib/client-api";
import { uploadFile } from "@/lib/upload";
import Notice from "@/components/ui/Notice";

interface PopupForm {
  active: boolean;
  eyebrow: string;
  title: string;
  text: string;
  code: string;
  button: string;
  link: string;
  image: string;
  delay: number | string;
  repeat: string;
}
const BLANK: PopupForm = { active: false, eyebrow: "", title: "", text: "", code: "", button: "Shop now", link: "/shop", image: "", delay: 3, repeat: "daily" };

/** The offer that pops up on the home page. */
export default function PopupEditor() {
  const [form, setForm] = useState<PopupForm | null>(null);
  const [coupons, setCoupons] = useState<{ code: string; active?: boolean }[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; warn?: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getJSON<{ settings: { popup?: Partial<PopupForm> } }>("/admin/settings"), getJSON<{ items: { code: string; active?: boolean }[] }>("/admin/coupons")])
      .then(([s, c]) => {
        setForm({ ...BLANK, ...s.settings?.popup });
        setCoupons(c.items);
      })
      .catch((e) => setMsg({ ok: false, text: (e as Error).message }));
  }, []);

  if (!form) return msg ? <Notice>{msg.text}</Notice> : <p className="text-muted">Loading…</p>;
  const set = (k: keyof PopupForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const off = form.code && !coupons.some((c) => c.code === form.code && c.active);

  return (
    <form
      className="max-w-2xl space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await putJSON("/admin/settings", { popup: { ...form, title: form.title.trim(), delay: Math.min(60, Math.max(0, Number(form.delay) || 0)) } });
          localStorage.removeItem(SEEN_KEY); // so you can see your own change
          // ask what visitors really get, instead of assuming
          const { settings } = await getJSON<{ settings: Record<string, unknown> }>("/settings");
          if (!form.active) setMsg({ ok: true, text: "Saved. The popup is off." });
          else if (settings.popup) setMsg({ ok: true, text: "Saved. The popup is live on the home page." });
          else if (!("popup" in settings)) setMsg({ ok: false, warn: true, text: "Saved, but visitors can't see it yet: the backend on Render is still the old version. Push the backend, then save here again." });
          else setMsg({ ok: false, warn: true, text: "Saved, but it stays hidden: its coupon is switched off or deleted. Turn the coupon on, or choose \"No coupon\"." });
        } catch (err) {
          setMsg({ ok: false, text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-sm text-muted">Shown on the home page only. When you change the offer, visitors who already closed the old one see it again.</p>
      <label className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white p-4 font-medium">
        <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[var(--brand)]" />
        Show the popup
      </label>
      <Field label="Small line on top" value={form.eyebrow} onChange={set("eyebrow")} />
      <Field label="Headline" required value={form.title} onChange={set("title")} />
      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">Text</span>
        <textarea rows={3} value={form.text} onChange={set("text")} className="field !h-auto py-3" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">Coupon</span>
        <select value={form.code} onChange={set("code")} className="field">
          <option value="">No coupon</option>
          {coupons.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
              {c.active ? "" : " (switched off)"}
            </option>
          ))}
        </select>
        {off && <Notice tone="warning">This coupon is switched off, so the popup stays hidden until it is on again.</Notice>}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Button text" value={form.button} onChange={set("button")} />
        <Field label="Button opens" value={form.link} onChange={set("link")} hint="For example /shop, /offers or /products/shilajit-resin" />
        <Field label="Show after (seconds)" type="number" min={0} max={60} step="any" value={form.delay} onChange={set("delay")} />
        <label className="flex flex-col gap-2">
          <span className="text-sm text-muted">Show the same offer again</span>
          <select value={form.repeat} onChange={set("repeat")} className="field">
            <option value="daily">Once a day per visitor</option>
            <option value="once">Only once per visitor</option>
            <option value="always">On every visit to the home page</option>
          </select>
        </label>
      </div>
      <div className="space-y-2">
        <Field label="Picture (optional)" value={form.image} onChange={set("image")} placeholder="Upload one or paste a link" />
        <input
          type="file"
          accept="image/*"
          aria-label="Upload a picture"
          className="text-sm"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              const image = await uploadFile(file);
              setForm((f) => ({ ...f!, image }));
            } catch (err) {
              setMsg({ ok: false, text: (err as Error).message });
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
      {msg && (
        <Notice tone={msg.ok ? "success" : msg.warn ? "warning" : "error"}>{msg.text}</Notice>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn btn-brand">
          {busy ? "Please wait…" : "Save popup"}
        </button>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem(SEEN_KEY); // closed earlier in this browser? show it again
            window.open("/", "_blank");
          }}
          className="btn btn-ghost"
        >
          See it on the home page
        </button>
      </div>
    </form>
  );
}
