"use client";

import { useEffect, useState } from "react";
import Field from "@/components/ui/Field";
import { postJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";

export type CodePurpose = "login" | "register" | "reset" | "verify";
type Failure = Error & { code?: string };

/**
 * Asks for a mobile number, sends a 6-digit code to it and checks the code.
 * `onDone` gets the server's answer: a session (login, verify) or a ticket for the next step.
 */
export default function PhoneCode<T>({
  purpose,
  initialPhone = "",
  button = "Send code",
  onDone,
  onFail,
}: {
  purpose: CodePurpose;
  initialPhone?: string;
  button?: string;
  onDone: (result: T, phone: string) => void | Promise<void>;
  /** return true when the problem was dealt with (e.g. by switching to another form) */
  onFail?: (err: Failure, phone: string) => boolean;
}) {
  const [phone, setPhone] = useState(initialPhone);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (err) {
      if (!onFail?.(err as Failure, phone)) setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const send = () =>
    run(async () => {
      const { resendIn } = await postJSON<{ resendIn: number }>("/auth/otp/send", { phone, purpose });
      setSent(true);
      setCode("");
      setWait(resendIn);
    });
  const check = () => run(async () => onDone(await postJSON<T>("/auth/otp/verify", { phone, purpose, code }), phone));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (sent) check();
        else send();
      }}
    >
      {!sent ? (
        <Field label="Mobile number" type="tel" autoComplete="tel" inputMode="tel" placeholder="10-digit mobile number" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      ) : (
        <>
          <p className="text-sm text-muted">
            We sent a 6-digit code to <span className="text-ink">{phone}</span>.{" "}
            <button type="button" className="text-brand hover:underline" onClick={() => setSent(false)}>
              Change
            </button>
          </p>
          <Field
            label="Code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            className="text-center text-xl tracking-[0.4em]"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </>
      )}
      {error && (
        <Notice>{error}</Notice>
      )}
      <button type="submit" disabled={busy} className="btn btn-brand w-full">
        {busy ? "Please wait…" : sent ? "Confirm code" : button}
      </button>
      {sent && (
        <button type="button" onClick={send} disabled={busy || wait > 0} className="w-full text-center text-sm text-brand hover:underline disabled:text-muted disabled:no-underline">
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
      )}
    </form>
  );
}
