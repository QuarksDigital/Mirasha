"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, type Session } from "@/components/providers/AuthProvider";
import Logo from "@/components/layout/Logo";
import Field from "@/components/ui/Field";
import { getJSON, postJSON } from "@/lib/client-api";
import PhoneCode from "./PhoneCode";
import Notice from "@/components/ui/Notice";
import { toast } from "@/lib/feedback";

type Mode = "login" | "register" | "reset";
type Ticket = { ticket: string; phone: string };

const HEADING: Record<Mode, [string, string]> = {
  login: ["Welcome back.", "Sign in to track orders and check out faster."],
  register: ["Join Mirasha.", "Save your details, track orders and get 10% off your first order."],
  reset: ["Forgot your password?", "Confirm your mobile number and choose a new one."],
};

export default function AuthForm({ whatsappNumber }: { whatsappNumber?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const { user, isAdmin, adminPath, login, register, accept, logout, loading } = useAuth();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : "login");
  const [otp, setOtp] = useState<boolean | null>(null); // are codes by SMS switched on?
  const [withCode, setWithCode] = useState(true);
  const [ticket, setTicket] = useState<Ticket | null>(null); // confirmed number, for register and reset
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Controlled, so details carry over when the form switches between Sign in and Create account.
  // (Confirm password is never carried over - it has to be typed.)
  const [fields, setFields] = useState({ name: "", phone: "", email: "", password: "", confirm: "" });
  const setField = (k: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement>) => setFields((f) => ({ ...f, [k]: e.target.value }));
  const reason = params.get("reason");
  const next = params.get("next");
  const safeNext = next && /^\/(?![/\\])/.test(next) ? next : "/account";

  useEffect(() => {
    getJSON<{ otp: boolean }>("/auth/config")
      .then((c) => setOtp(c.otp))
      .catch(() => setOtp(false));
  }, []);

  if (!loading && user) {
    return (
      <div className="mx-auto max-w-md rounded-[36px] bg-bone p-8 text-center md:p-10">
        <p className="eyebrow">Signed in</p>
        <h1 className="headline mt-3 text-3xl">Hello, {user.name.split(" ")[0]}.</h1>
        <p className="mt-2 text-muted">{user.email}</p>
        <div className="mt-8 flex flex-col gap-3">
          {isAdmin && adminPath && (
            <a href={`/${adminPath}`} className="btn btn-primary">
              Open admin panel
            </a>
          )}
          <Link href={safeNext} className="btn btn-brand">
            {safeNext === "/account" ? "Go to my account" : "Continue"}
          </Link>
          <button type="button" onClick={() => logout()} className="text-sm text-muted hover:text-ink">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const switchTo = (m: Mode, message: string | null = null) => {
    setMode(m);
    setError(null);
    setNotice(message);
    setTicket(null);
    setFields((f) => ({ ...f, confirm: "" }));
  };
  // Admins stay on the signed-in card (with the admin button); everyone else continues.
  const finish = (s: Session) => {
    toast.success(`You're signed in, ${s.user?.name.split(" ")[0] ?? "welcome"}.`);
    if (!s.isAdmin) router.push(safeNext);
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = fields.email.trim();
    setError(null);
    if (mode !== "login" && fields.password !== fields.confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") finish(await login(email, fields.password));
      else if (mode === "reset") finish(accept(await postJSON<Session>("/auth/reset", { ticket: ticket?.ticket, password: fields.password })));
      else finish(await register({ name: fields.name.trim(), email, phone: fields.phone.trim(), password: fields.password, ticket: ticket?.ticket }));
    } catch (err) {
      const code = (err as { code?: string }).code;
      // No account yet: take what they typed over to "Create account".
      if (mode === "login" && code === "no_account") switchTo("register", "We couldn't find an account with these details, so let's create one.");
      // Already registered: take it over to "Sign in".
      else if (mode === "register" && code === "email_exists") {
        setWithCode(false);
        switchTo("login", "You already have an account with this email. Your details are filled in - press Sign in to continue.");
      } else if (mode === "register" && code === "account_exists") switchTo("login", (err as Error).message);
      else if (code === "ticket_expired") {
        setTicket(null);
        setError((err as Error).message);
      } else setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const passwords = (
    <>
      <Field label={mode === "reset" ? "New password" : "Password"} type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" value={fields.password} onChange={setField("password")} />
      <Field label="Confirm password" type="password" autoComplete="new-password" required minLength={8} value={fields.confirm} onChange={setField("confirm")} />
    </>
  );
  const problem = error && (
    <Notice>{error}</Notice>
  );
  const submit = (label: string) => (
    <button type="submit" disabled={busy} className="btn btn-brand w-full">
      {busy ? "Please wait…" : label}
    </button>
  );

  let form: React.ReactNode;
  if (otp === null) {
    form = <div className="h-48 animate-pulse rounded-2xl bg-white/60" />;
  } else if (mode === "login" && otp && withCode) {
    form = (
      <PhoneCode<Session>
        key="login"
        purpose="login"
        initialPhone={fields.phone}
        onDone={(s) => finish(accept(s))}
        onFail={(err, phone) => {
          if (err.code !== "no_account") return false;
          setFields((f) => ({ ...f, phone }));
          switchTo("register", err.message);
          return true;
        }}
      />
    );
  } else if (mode === "login") {
    form = (
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label={otp ? "Email or mobile number" : "Email"} name="email" autoComplete="username" required value={fields.email} onChange={setField("email")} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required value={fields.password} onChange={setField("password")} />
        <button type="button" onClick={() => switchTo("reset")} className="text-sm text-brand hover:underline">
          Forgot password?
        </button>
        {problem}
        {submit("Sign in")}
      </form>
    );
  } else if (mode === "reset" && !otp) {
    form = (
      <div className="space-y-4 text-sm leading-relaxed text-muted">
        <p>Message us on WhatsApp from the mobile number on your account and we&apos;ll help you get back in.</p>
        {whatsappNumber && (
          <a href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi Mirasha! I forgot my password and need help signing in.")}`} target="_blank" rel="noreferrer" className="btn btn-brand w-full">
            Message us on WhatsApp
          </a>
        )}
      </div>
    );
  } else if (otp && !ticket) {
    // register and reset both start with a confirmed mobile number
    form = (
      <>
        {problem && <div className="mb-4">{problem}</div>}
        <PhoneCode<{ ticket: string; details?: { name: string; email: string } | null }>
          key={mode}
          purpose={mode === "reset" ? "reset" : "register"}
          initialPhone={fields.phone}
          onDone={(r, phone) => {
            setError(null);
            setTicket({ ticket: r.ticket, phone });
            // details from an earlier order with this number
            if (r.details) {
              setFields((f) => ({ ...f, name: f.name || r.details!.name, email: f.email || r.details!.email }));
              setNotice("Welcome back! We found your details from an earlier order.");
            } else setNotice(null);
          }}
          onFail={(err, phone) => {
            if (err.code !== "account_exists") return false;
            setFields((f) => ({ ...f, phone }));
            setWithCode(true);
            switchTo("login", err.message);
            return true;
          }}
        />
      </>
    );
  } else {
    form = (
      <form onSubmit={onSubmit} className="space-y-4">
        {ticket && <p className="text-sm text-brand">✓ {ticket.phone} confirmed</p>}
        {mode === "register" && (
          <>
            <Field label="Full name" name="name" autoComplete="name" required minLength={2} value={fields.name} onChange={setField("name")} />
            {!ticket && <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" placeholder="10-digit mobile number" required value={fields.phone} onChange={setField("phone")} />}
            <Field label="Email" name="email" type="email" autoComplete="email" required value={fields.email} onChange={setField("email")} />
          </>
        )}
        {passwords}
        {problem}
        {submit(mode === "register" ? "Create account" : "Save password and sign in")}
      </form>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 flex justify-center text-ink">
        <Logo height={34} />
      </div>
      <div className="rounded-[36px] bg-bone p-7 md:p-10">
        <div className="grid grid-cols-2 rounded-full bg-white p-1" role="tablist">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchTo(m)}
              className={`rounded-full py-2.5 text-sm font-medium transition-colors ${mode === m ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
            >
              {m === "login" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <h1 className="headline mt-8 text-3xl">{HEADING[mode][0]}</h1>
        <p className="mt-2 text-sm text-muted">{HEADING[mode][1]}</p>

        {(reason === "cart" || reason === "checkout") && !notice && (
          <Notice tone="info" className="mt-5">
            Please sign in or create an account to {reason === "cart" ? "add items to your cart" : "check out"}. {reason === "cart" ? "We'll add the item for you right after." : ""}
          </Notice>
        )}
        {notice && <Notice tone="info" className="mt-5">{notice}</Notice>}

        <div className="mt-7">{form}</div>

        {mode === "login" && otp && (
          <button
            type="button"
            onClick={() => {
              setWithCode(!withCode);
              setError(null);
            }}
            className="mt-5 w-full text-center text-sm text-brand hover:underline"
          >
            {withCode ? "Use a password instead" : "Get a code on my mobile instead"}
          </button>
        )}
        {mode === "reset" && (
          <button type="button" onClick={() => switchTo("login")} className="mt-5 w-full text-center text-sm text-brand hover:underline">
            Back to sign in
          </button>
        )}
      </div>
    </div>
  );
}
