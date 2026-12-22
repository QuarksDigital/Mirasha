"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, type AccountUser, type Session } from "@/components/providers/AuthProvider";
import Field from "@/components/ui/Field";
import { getJSON, postJSON } from "@/lib/client-api";
import PhoneCode from "./PhoneCode";
import Notice from "@/components/ui/Notice";

const card = "space-y-4 rounded-[28px] bg-bone p-6 md:p-8";
const title = "text-xl font-semibold tracking-tight";

type Values = (name: string) => string;

/** One form: sends what `build` returns and says how it went. A text answer from `build` is a mistake to show. */
function useSave(send: (v: Values) => Promise<unknown> | string, done = "Saved.") {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const result = send((k) => String(data.get(k) ?? "").trim());
    if (typeof result === "string") return setMsg({ ok: false, text: result });
    setBusy(true);
    try {
      await result;
      setMsg({ ok: true, text: done });
      form.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((i) => (i.value = ""));
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const note = msg && (
    <Notice tone={msg.ok ? "success" : "error"}>{msg.text}</Notice>
  );
  return { onSubmit, note, busy };
}

export function PersonalDetails({ user }: { user: AccountUser }) {
  const { update, accept } = useAuth();
  const [otp, setOtp] = useState(false);
  const [changing, setChanging] = useState(false);
  const details = useSave((v) => update({ name: v("name"), altPhone: v("altPhone"), birthday: v("birthday"), gender: v("gender"), ...(!otp && { phone: v("phone") }) }));
  const offers = useSave((v) => update({ offers: { email: v("email") === "on", whatsapp: v("whatsapp") === "on" } }));

  useEffect(() => {
    getJSON<{ otp: boolean }>("/auth/config")
      .then((c) => setOtp(c.otp))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <form onSubmit={details.onSubmit} className={card}>
        <h2 className={title}>Personal details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Full name" defaultValue={user.name} required minLength={2} autoComplete="name" />
          <Field label="Email" value={user.email} readOnly disabled hint="To change it, please contact us." />
          {!otp && <Field name="phone" label="Mobile number" type="tel" defaultValue={user.phone} required autoComplete="tel" />}
          <Field name="altPhone" label="Alternate number (optional)" type="tel" defaultValue={user.altPhone} hint="If the courier can't reach you" />
          <Field name="birthday" label="Date of birth (optional)" type="date" defaultValue={user.birthday} max={new Date().toISOString().slice(0, 10)} autoComplete="bday" />
          <label className="flex flex-col gap-2">
            <span className="text-sm text-muted">Gender (optional)</span>
            <select name="gender" defaultValue={user.gender ?? ""} className="field">
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>
        {details.note}
        <button type="submit" disabled={details.busy} className="btn btn-brand !h-11">
          Save details
        </button>
      </form>

      {otp && (
        <div className={card}>
          <h2 className={title}>Mobile number</h2>
          <p className="text-sm text-muted">
            {user.phone || "Not added yet"} {user.phone && <span className={user.phoneVerified ? "text-brand" : "text-gold"}>{user.phoneVerified ? "✓ Confirmed" : "Not confirmed"}</span>}
          </p>
          {changing || !user.phoneVerified ? (
            <PhoneCode<Session>
              purpose="verify"
              initialPhone={user.phoneVerified ? "" : user.phone}
              onDone={(s) => {
                accept(s);
                setChanging(false);
              }}
            />
          ) : (
            <button type="button" onClick={() => setChanging(true)} className="btn btn-ghost !h-11">
              Change number
            </button>
          )}
        </div>
      )}

      <form onSubmit={offers.onSubmit} className={card}>
        <h2 className={title}>Offers and news</h2>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="email" defaultChecked={user.offers?.email} className="h-4 w-4 accent-[var(--brand)]" /> Send me offers by email
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="whatsapp" defaultChecked={user.offers?.whatsapp} className="h-4 w-4 accent-[var(--brand)]" /> Send me offers on WhatsApp
        </label>
        <p className="text-xs text-muted">Updates about your orders are always sent.</p>
        {offers.note}
        <button type="submit" disabled={offers.busy} className="btn btn-brand !h-11">
          Save choices
        </button>
      </form>
    </div>
  );
}

export function Security({ user, isAdmin }: { user: AccountUser; isAdmin: boolean }) {
  const { update, accept, logout } = useAuth();
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const password = useSave((v) => (v("newPassword") !== v("confirm") ? "The two new passwords don't match." : update({ currentPassword: v("currentPassword"), newPassword: v("newPassword") })), "Password changed.");
  const others = useSave(() => postJSON<Session>("/auth/signout-others", {}).then(accept), "Done. Only this device is signed in now.");
  const remove = useSave((v) =>
    postJSON("/auth/delete", { password: v("password") }).then(async () => {
      await logout().catch(() => {});
      router.push("/");
    })
  );

  return (
    <div className="space-y-5">
      <form onSubmit={password.onSubmit} className={card}>
        <h2 className={title}>Change password</h2>
        <Field name="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="newPassword" label="New password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters. Other devices will be signed out." />
          <Field name="confirm" label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        {password.note}
        <button type="submit" disabled={password.busy} className="btn btn-brand !h-11">
          Change password
        </button>
      </form>

      <form onSubmit={others.onSubmit} className={card}>
        <h2 className={title}>Signed-in devices</h2>
        <p className="text-sm text-muted">
          {user.lastLoginAt && `Last sign-in: ${new Date(user.lastLoginAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}. `}
          Lost a phone or used a shared computer? Sign out everywhere else.
        </p>
        {others.note}
        <button type="submit" disabled={others.busy} className="btn btn-ghost !h-11">
          Sign out other devices
        </button>
      </form>

      <div className={card}>
        <h2 className={title}>Payment details</h2>
        <p className="text-sm text-muted">Cards, UPI and bank details are entered only on the secure payment page. We never see or store them here.</p>
      </div>

      {!isAdmin && (
        <form onSubmit={remove.onSubmit} className={card}>
          <h2 className={title}>Delete account</h2>
          <p className="text-sm text-muted">Removes your profile, addresses, wishlist and reviews for good. We keep past invoices, as tax law requires.</p>
          {closing ? (
            <>
              <Field name="password" label="Enter your password to confirm" type="password" autoComplete="current-password" required />
              {remove.note}
              <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={remove.busy} className="btn !h-11 bg-red-700 text-white">
                  Delete my account
                </button>
                <button type="button" onClick={() => setClosing(false)} className="btn btn-ghost !h-11">
                  Keep it
                </button>
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setClosing(true)} className="text-sm text-red-700 hover:underline">
              Delete my account
            </button>
          )}
        </form>
      )}
    </div>
  );
}
