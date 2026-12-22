"use client";

import { useState } from "react";
import type { Address } from "@/components/providers/AuthProvider";
import Field from "@/components/ui/Field";
import { STATES } from "@/lib/states";
import Notice from "@/components/ui/Notice";

/** Adds or edits one saved address. */
export default function AddressForm({ address, name, phone, onSave, onCancel }: { address?: Address; name?: string; phone?: string; onSave: (a: Address) => Promise<void>; onCancel?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const v = (k: string) => String(f.get(k) ?? "").trim();
        setBusy(true);
        setError(null);
        try {
          await onSave({ id: address?.id, label: v("label"), name: v("name"), phone: v("phone"), line1: v("line1"), line2: v("line2"), city: v("city"), state: v("state"), pincode: v("pincode"), isDefault: f.get("isDefault") === "on" });
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <Field name="name" label="Name of the person receiving it" autoComplete="name" required defaultValue={address?.name || name} />
      <Field name="phone" label="Mobile number for the courier" type="tel" autoComplete="tel" pattern="[6-9][0-9]{9}" title="10-digit mobile number" required defaultValue={address?.phone || phone} />
      <Field name="line1" label="House no., building, street" autoComplete="address-line1" required wide defaultValue={address?.line1} />
      <Field name="line2" label="Area, landmark (optional)" autoComplete="address-line2" wide defaultValue={address?.line2} />
      <Field name="pincode" label="PIN code" inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" title="6-digit PIN code" required defaultValue={address?.pincode} />
      <Field name="city" label="City" autoComplete="address-level2" required defaultValue={address?.city} />
      <label className="flex flex-col gap-2">
        <span className="text-sm text-muted">State</span>
        <select name="state" required defaultValue={address?.state && STATES.includes(address.state) ? address.state : ""} className="field">
          <option value="" disabled>
            Select state
          </option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <Field name="label" label="Save as (optional)" placeholder="Home, Office…" defaultValue={address?.label} />
      <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
        <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="h-4 w-4 accent-[var(--brand)]" />
        Use as my default address
      </label>
      {error && (
        <Notice className="sm:col-span-2">{error}</Notice>
      )}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn btn-brand !h-11">
          {busy ? "Saving…" : "Save address"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-ghost !h-11">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
