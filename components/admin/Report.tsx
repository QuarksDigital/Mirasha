"use client";

import { useState } from "react";
import Notice from "@/components/ui/Notice";
import { formatPrice } from "@/lib/format";
import { Panel, useLoad } from "./AdminSections";

type Numbers = { visitors: number; views: number; carts: number; checkouts: number; orders: number; revenue: number };
type Day = { date: string; visitors: number; views: number; orders: number; revenue: number };
interface Visits {
  days: number;
  since: string | null;
  now: Numbers;
  before: Numbers | null;
  words: string[];
  daily: Day[];
  pages: { path: string; name: string; views: number }[];
  products: { slug: string; name: string; views: number; carts: number }[];
  sources: { source: string; visitors: number }[];
  searches: { q: string; count: number }[];
}

const PERIODS = [7, 30, 90];
const count = (n: number) => n.toLocaleString("en-IN");
const dayName = (date: string) => new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** A round number at or above the highest day, for the line at the top of the chart. */
function ceiling(n: number) {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 5, 10].map((m) => m * step).find((x) => x >= n)!;
}

function Figure({ label, value, now, before, help }: { label: string; value: string; now: number; before?: number; help: string }) {
  const diff = before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="rounded-2xl border border-line/70 bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      {diff !== null && (
        <p className={`mt-1 text-sm font-medium ${diff > 0 ? "text-[#0b6b2e]" : diff < 0 ? "text-[#a4262c]" : "text-muted"}`}>
          {diff > 0 ? "▲" : diff < 0 ? "▼" : ""} {Math.abs(diff)}% <span className="font-normal text-muted">{diff > 0 ? "more" : diff < 0 ? "less" : "change"} than before</span>
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-muted">{help}</p>
    </div>
  );
}

function Chart({ daily }: { daily: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const top = ceiling(Math.max(...daily.map((d) => d.visitors)));
  const shown = at === null ? null : daily[at];
  return (
    <>
      <div className="flex gap-3">
        <div className="relative h-52 w-8 shrink-0 text-right text-xs tabular-nums text-muted" aria-hidden>
          <span className="absolute right-0 top-0 -translate-y-1/2">{count(top)}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{count(top / 2)}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
        </div>
        <div className="relative h-52 min-w-0 flex-1" onPointerLeave={() => setAt(null)}>
          {[0, 50, 100].map((y) => (
            <span key={y} className="absolute inset-x-0 h-px bg-line/70" style={{ top: `${y}%` }} />
          ))}
          <div className="absolute inset-0 flex items-stretch">
            {daily.map((d, i) => (
              <button
                key={d.date}
                type="button"
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
                onBlur={() => setAt(null)}
                aria-label={`${dayName(d.date)}: ${count(d.visitors)} visitors, ${count(d.views)} pages opened, ${d.orders} orders`}
                className="flex min-w-0 flex-1 cursor-default items-end justify-center px-px outline-none"
              >
                <span className={`block w-full max-w-6 rounded-t-[4px] bg-brand transition-opacity ${at !== null && at !== i ? "opacity-45" : ""}`} style={{ height: `${(d.visitors / top) * 100}%` }} />
              </button>
            ))}
          </div>
          {shown && (
            <div className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-xl bg-ink px-3.5 py-2.5 text-xs text-white/75 shadow-lg" style={{ left: `${((at! + 0.5) / daily.length) * 100}%`, transform: `translateX(${at! < daily.length / 3 ? "-10%" : at! > (daily.length * 2) / 3 ? "-90%" : "-50%"})` }}>
              <p>{dayName(shown.date)}</p>
              <p className="mt-1"><span className="text-sm font-semibold text-white">{count(shown.visitors)}</span> visitors</p>
              <p><span className="font-semibold text-white">{count(shown.views)}</span> pages opened</p>
              <p><span className="font-semibold text-white">{shown.orders}</span> orders, {formatPrice(shown.revenue)} paid</p>
            </div>
          )}
        </div>
      </div>
      <div className="ml-11 mt-2 flex justify-between text-xs text-muted">
        <span>{dayName(daily[0].date)}</span>
        <span>{dayName(daily[Math.floor(daily.length / 2)].date)}</span>
        <span>Today</span>
      </div>
      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-brand hover:underline">Show as a table</summary>
        <div className="mt-3 max-h-80 overflow-auto" data-lenis-prevent>
          <table className="w-full min-w-[26rem] text-left tabular-nums">
            <thead className="sticky top-0 bg-white text-muted">
              <tr>{["Day", "Visitors", "Pages opened", "Orders", "Paid"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {[...daily].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="py-2 pr-4">{dayName(d.date)}</td>
                  <td className="pr-4">{count(d.visitors)}</td>
                  <td className="pr-4">{count(d.views)}</td>
                  <td className="pr-4">{d.orders}</td>
                  <td>{formatPrice(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** A ranking: name, a thin bar for its size, and the number. */
function Ranking({ rows, empty }: { rows: { key: string; label: React.ReactNode; n: number; extra?: string }[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-3.5 text-sm">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between gap-4">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold">{count(r.n)}</span>
              {r.extra && <span className="text-muted"> {r.extra}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-bone">
            <div className="h-full rounded-full bg-brand" style={{ width: `${r.n ? Math.max(1, (r.n / max) * 100) : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Report() {
  const [days, setDays] = useState(30);
  const { data, error } = useLoad<Visits>(`/admin/report?days=${days}`);
  if (error) return <Notice>{error}</Notice>;
  if (!data) return <p className="text-muted">Loading…</p>;
  const { now, before } = data;
  const steps = [
    ["Visitors", now.visitors],
    ["Added to cart or Buy now", now.carts],
    ["Payment page opened", now.checkouts],
    ["Orders placed", now.orders],
  ] as const;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Period">
        {PERIODS.map((d) => (
          <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={d === days} className={`h-11 rounded-full px-5 text-sm font-medium transition-colors ${d === days ? "bg-brand text-white" : "border border-line bg-white hover:border-brand"}`}>
            Last {d} days
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-brand-soft p-6">
        <p className="font-semibold">In short</p>
        <ul className="mt-3 max-w-4xl space-y-2 leading-relaxed">
          {data.words.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
        {data.since && !before && <p className="mt-3 text-sm text-muted">Counting since {dayName(data.since)}. A comparison with the period before appears once there are enough days.</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Visitors" value={count(now.visitors)} now={now.visitors} before={before?.visitors} help="Browsers per day, added up. Somebody who comes on three days counts three times." />
        <Figure label="Pages opened" value={count(now.views)} now={now.views} before={before?.views} help={`${now.visitors ? (now.views / now.visitors).toFixed(1) : 0} pages per visitor`} />
        <Figure label="Orders" value={count(now.orders)} now={now.orders} before={before?.orders} help={`${now.visitors ? ((now.orders / now.visitors) * 100).toFixed(1) : 0} orders for every 100 visitors. Cancelled ones are left out.`} />
        <Figure label="Paid" value={formatPrice(now.revenue)} now={now.revenue} before={before?.revenue} help="Cash on delivery counts once the order is marked as paid." />
      </div>

      <Panel title="Visitors per day">
        <Chart daily={data.daily} />
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="From visit to order">
          <Ranking empty="" rows={steps.map(([label, n]) => ({ key: label, label, n }))} />
          <p className="mt-4 text-xs leading-relaxed text-muted">How often each step happened. One person can add several products.</p>
        </Panel>
        <Panel title="Where visitors come from">
          <Ranking empty="No visitors counted yet." rows={data.sources.map((s) => ({ key: s.source, label: s.source, n: s.visitors }))} />
          <p className="mt-4 text-xs leading-relaxed text-muted">Direct means that they typed the address, used a bookmark, or came from an app that doesn&apos;t say so. For posts and ads, add ?utm_source=instagram to the link to see them here.</p>
        </Panel>
        <Panel title="Products looked at">
          <Ranking empty="No product page was opened yet." rows={data.products.map((p) => ({ key: p.slug, label: <a href={`/products/${p.slug}`} target="_blank" className="hover:underline">{p.name}</a>, n: p.views, extra: `views, ${count(p.carts)} added` }))} />
        </Panel>
        <Panel title="Pages opened most">
          <Ranking empty="No page was opened yet." rows={data.pages.map((p) => ({ key: p.path, label: <a href={p.path} target="_blank" className="hover:underline">{p.name}</a>, n: p.views }))} />
        </Panel>
        <Panel title="What people search for">
          <Ranking empty="Nobody has used the search yet." rows={data.searches.map((s) => ({ key: s.q, label: s.q, n: s.count }))} />
        </Panel>
        <Panel title="Ask Mira about it">
          <p className="text-sm leading-relaxed text-muted">Mira, the assistant at the bottom right of the website, reads these numbers when you are signed in as an admin. Ask for example: &quot;Write me a report of the last 30 days and what we should improve&quot;.</p>
          <p className="mt-3 text-sm leading-relaxed text-muted">Your own visits as an admin, and search engines, are not counted.</p>
        </Panel>
      </div>
    </div>
  );
}
