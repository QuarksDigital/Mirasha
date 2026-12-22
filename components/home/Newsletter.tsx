"use client";

import { T } from "@/components/edit/T";

import { useState } from "react";
import { postJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";

export default function Newsletter() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="border-t border-line/60 py-24 md:py-32">
      <div className="container-x mx-auto max-w-2xl text-center">
        <T as="h2" k="home.newsletter.title" d="Seasonal wisdom, in your inbox." className="headline block text-4xl md:text-5xl" />
        <T as="p" k="home.newsletter.body" d="Ritucharya guides, dosha tips and early access to new formulations. Plus 10% off your first order." className="mt-4 text-lg text-muted" />
        {done ? (
          <Notice tone="success" className="mx-auto mt-10 max-w-sm">
            <T k="home.newsletter.thanks" d="Thanks - you're on the list." />
          </Notice>
        ) : (
          <form
            className="mx-auto mt-10 flex max-w-md flex-col gap-3 sm:flex-row"
            onSubmit={async (e) => {
              e.preventDefault();
              const email = String(new FormData(e.currentTarget).get("email") ?? "");
              setBusy(true);
              setError(null);
              try {
                await postJSON("/newsletter", { email, source: "home" });
                setDone(true);
              } catch (err) {
                setError((err as Error).message || "Couldn't subscribe - please try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label htmlFor="nl-email" className="sr-only">
              Email address
            </label>
            <input id="nl-email" name="email" type="email" required autoComplete="email" maxLength={254} placeholder="Email address" className="field !rounded-full" />
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
        )}
        {error && !done && (
          <Notice className="mx-auto mt-3 max-w-md">{error}</Notice>
        )}
      </div>
    </section>
  );
}
