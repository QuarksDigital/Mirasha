"use client";

import { useCallback, useEffect, useState } from "react";
import { getJSON, postJSON, putJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";
import { ask } from "@/lib/feedback";

type Row = {
  id: string;
  name: string;
  error: string | null;
  inShopify: boolean;
  differences: { what: string; website: string | number; shopify: string | number }[];
};
type Compare = {
  configured: boolean;
  enabled: boolean;
  lastPullAt: string | null;
  lastPullError: string | null;
  instant: boolean;
  instantError: string | null;
  ordersAutomatic?: boolean;
  ordersRefused?: boolean;
  orderIds?: { current: string; suffix: string; prefix: string; next: string; ok: boolean; lastNumber: number } | null;
  missingScopes: string[];
  rows: Row[];
  onlyInShopify: { title: string; handle: string; status: string }[];
  coupons: { allowed: boolean; rows: Row[]; onlyInShopify: string[] } | null;
};

function Differences({ row }: { row: Row }) {
  if (!row.differences.length) return null;
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="py-1 pr-4 font-medium">Difference</th>
            <th className="py-1 pr-4 font-medium">Website</th>
            <th className="py-1 font-medium">Shopify</th>
          </tr>
        </thead>
        <tbody>
          {row.differences.map((d) => (
            <tr key={d.what} className="border-t border-line/60">
              <td className="py-1.5 pr-4 text-muted">{d.what}</td>
              <td className="py-1.5 pr-4">{d.website}</td>
              <td className="py-1.5">{d.shopify}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Compares the website's products with the Shopify store, fixes differences, and switches the sync on. */
export default function ShopifySync() {
  const [data, setData] = useState<Compare | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await getJSON<Compare>("/admin/shopify/compare"));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() sets state after the request resolves
    load();
  }, [load]);

  const act = async (label: string, job: () => Promise<string>) => {
    setBusy(label);
    setNote(null);
    setError(null);
    let failed: string | null = null;
    try {
      setNote(await job());
    } catch (e) {
      failed = (e as Error).message;
    }
    await load();
    if (failed) setError(failed);
    setBusy(null);
  };

  if (!data) return error ? <Notice>{error}</Notice> : <p className="text-muted">Comparing with Shopify…</p>;

  if (!data.configured)
    return (
      <p className="max-w-xl rounded-2xl border border-line/70 bg-white p-6 text-sm leading-relaxed">
        The Shopify sync isn&apos;t connected yet. Add <code>SHOPIFY_CLIENT_ID</code> and <code>SHOPIFY_CLIENT_SECRET</code> to the server&apos;s environment settings, then reload this page.
      </p>
    );

  if (data.missingScopes.length)
    return (
      <p className="max-w-xl rounded-2xl border border-line/70 bg-white p-6 text-sm leading-relaxed">
        The Shopify app is connected but is missing these permissions: <code>{data.missingScopes.join(", ")}</code>. Add them to the app, release a new version, and approve it on the store.
      </p>
    );

  const differs = (r: Row) => !r.inShopify || r.differences.length > 0 || r.error;
  const different = data.rows.filter(differs);
  const coupons = data.coupons?.rows.filter(differs) ?? [];

  const push = (r: Row) =>
    act(r.id, async () => {
      if (r.inShopify && !(await ask({ title: `Send “${r.name}” to Shopify?`, text: "Its name, description, photos, prices and stock there are replaced with the website's.", yes: "Send" }))) return "Nothing sent.";
      await postJSON(`/admin/shopify/products/${r.id}/push`, {});
      return `“${r.name}” was sent to Shopify.`;
    });

  const pushCoupon = (r: Row) =>
    act(r.id, async () => {
      if (r.inShopify && !(await ask({ title: `Send ${r.name} to Shopify?`, text: "Its rules there are replaced with the website's.", yes: "Send" }))) return "Nothing sent.";
      await postJSON(`/admin/shopify/coupons/${r.id}/push`, {});
      return `${r.name} was sent to Shopify.`;
    });

  const pull = (r: Row) =>
    act(r.id, async () => {
      if (!(await ask({ title: "Copy from Shopify?", text: `The website takes over Shopify's prices and stock for “${r.name}”.`, yes: "Copy" }))) return "Nothing copied.";
      await postJSON(`/admin/shopify/products/${r.id}/pull`, {});
      return `Prices and stock of “${r.name}” were copied from Shopify.`;
    });

  const toggle = () =>
    act("toggle", async () => {
      if (!data.enabled && !(await ask({ title: "Turn the sync on?", text: "The website's stock is then replaced with Shopify's, and product and coupon edits made here are sent to Shopify.", yes: "Turn on" }))) return "The sync is still off.";
      await putJSON("/admin/shopify/sync", { enabled: !data.enabled });
      return data.enabled ? "The sync is off." : "The sync is on. From now on, changes on either side reach the other.";
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line/70 bg-white p-5">
        <div className="min-w-0 flex-1">
          <p className="font-medium">Sync is {data.enabled ? "on" : "off"}</p>
          <p className="mt-1 text-sm text-muted">
            {data.enabled
              ? `Edits here go to Shopify when you save, and edits in Shopify ${data.instant ? "appear here within seconds" : "appear here within about 5 minutes"}${data.lastPullAt ? `, last checked ${new Date(data.lastPullAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""}.`
              : "Settle the differences below first, then turn it on."}
          </p>
          {data.enabled && data.ordersAutomatic === false && (
            <p className="mt-1 text-sm text-muted">
              Orders arrive through the notifications set up by hand in Shopify. {data.ordersRefused ? (
                "To have orders and tracking connect themselves, the Shopify app needs “Protected customer data access”: request it in the app's API access settings, including name, email, phone and address."
              ) : (
                <>
                  To have orders and tracking connect themselves, add <code>read_orders</code> and <code>read_fulfillments</code> to the Shopify app and approve them.
                </>
              )}
            </p>
          )}
          {data.orderIds &&
            (data.orderIds.ok ? (
              <p className="mt-1 text-sm text-muted">
                Order IDs are the same here and in Shopify. The next one is {data.orderIds.next}.{data.orderIds.lastNumber < 1_000_000 && ` After order number ${data.orderIds.lastNumber}, come back here for the new prefix.`}
              </p>
            ) : (
              <Notice tone="warning" className="mt-2">
                Order IDs in Shopify don&apos;t match yet. In Shopify, open Settings, General, Order ID, set the prefix to <b>{data.orderIds.prefix}</b> and leave the suffix empty. The next order is then {data.orderIds.next} everywhere.
              </Notice>
            ))}
          {data.enabled && data.instantError && <Notice tone="warning" className="mt-2">Instant updates aren&apos;t on yet: {data.instantError}</Notice>}
          {data.lastPullError && <Notice className="mt-2">Last check failed: {data.lastPullError}</Notice>}
        </div>
        {data.enabled && (
          <button type="button" disabled={busy !== null} onClick={() => act("stock", async () => `${(await postJSON<{ changed: number }>("/admin/shopify/pull", {})).changed} changes brought over.`)} className="btn btn-ghost !h-10">
            Check now
          </button>
        )}
        <button type="button" disabled={busy !== null} onClick={toggle} className={`btn !h-10 ${data.enabled ? "btn-ghost" : "btn-brand"}`}>
          {data.enabled ? "Turn off" : "Turn on"}
        </button>
      </div>

      <div aria-live="polite">
        {error && <Notice className="mt-4">{error}</Notice>}
        {note && <Notice tone={/^(Nothing|The sync is still off)/.test(note) ? "info" : "success"} className="mt-4">{note}</Notice>}
      </div>

      <h2 className="mt-8 text-lg font-semibold">Products</h2>
      <p className="mt-1 text-sm text-muted">
        {different.length ? `${different.length} of ${data.rows.length} products differ.` : `All ${data.rows.length} products match.`}
      </p>
      <ul className="mt-3 space-y-3">
        {different.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line/70 bg-white p-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto font-medium">{r.name}</p>
              {r.inShopify && (
                <button type="button" disabled={busy !== null} onClick={() => pull(r)} className="btn btn-ghost !h-9 !px-4 text-sm">
                  Use Shopify&apos;s price and stock
                </button>
              )}
              <button type="button" disabled={busy !== null} onClick={() => push(r)} className="btn btn-brand !h-9 !px-4 text-sm">
                {busy === r.id ? "Working…" : r.inShopify ? "Use the website's" : "Add to Shopify"}
              </button>
            </div>
            {r.error && <Notice className="mt-2">{r.error}</Notice>}
            {!r.inShopify && <p className="mt-2 text-sm text-muted">Not in Shopify, so customers can&apos;t pay for it.</p>}
            <Differences row={r} />
          </li>
        ))}
      </ul>

      {data.onlyInShopify.length > 0 && (
        <div className="mt-8">
          <p className="font-medium">Only in Shopify</p>
          <p className="mt-1 text-sm text-muted">These were in Shopify before the sync and aren&apos;t on the website. New products added there from now on appear here by themselves, hidden until you complete them: {data.onlyInShopify.map((p) => p.title).join(", ")}.</p>
        </div>
      )}

      {data.coupons && (
        <>
          <h2 className="mt-10 text-lg font-semibold">Coupons</h2>
          {!data.coupons.allowed ? (
            <p className="mt-3 max-w-xl rounded-2xl border border-line/70 bg-white p-5 text-sm leading-relaxed">
              Coupons aren&apos;t syncing yet, because the Shopify app needs one more permission: <code>write_discounts</code>. Add it to the app, release a new version, and approve it on the store.
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">
                {coupons.length ? `${coupons.length} of ${data.coupons.rows.length} coupons differ.` : `All ${data.coupons.rows.length} coupons match.`}
              </p>
              <ul className="mt-3 space-y-3">
                {coupons.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-line/70 bg-white p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="mr-auto font-medium">{r.name}</p>
                      <button type="button" disabled={busy !== null} onClick={() => pushCoupon(r)} className="btn btn-brand !h-9 !px-4 text-sm">
                        {busy === r.id ? "Working…" : r.inShopify ? "Use the website's" : "Add to Shopify"}
                      </button>
                    </div>
                    {r.error && <Notice className="mt-2">{r.error}</Notice>}
                    {!r.inShopify && <p className="mt-2 text-sm text-muted">Not in Shopify, so it won&apos;t work at checkout.</p>}
                    <Differences row={r} />
                  </li>
                ))}
              </ul>
              {data.coupons.onlyInShopify.length > 0 && <p className="mt-4 text-sm text-muted">Only in Shopify, left alone: {data.coupons.onlyInShopify.join(", ")}.</p>}
            </>
          )}
        </>
      )}
    </div>
  );
}
