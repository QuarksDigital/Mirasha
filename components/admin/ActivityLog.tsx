"use client";

import { useCallback, useEffect, useState } from "react";
import { getJSON } from "@/lib/client-api";
import Notice from "@/components/ui/Notice";
import { Expand } from "@/components/ui/Motion";

interface Change {
  field: string;
  from?: unknown;
  to?: unknown;
}
interface Log {
  _id: string;
  at: string;
  admin?: { email?: string; name?: string };
  action: string;
  resource: string;
  targetLabel?: string | null;
  changes?: Change[];
  summary: string;
}

const RESOURCES: Record<string, string> = {
  "page-content": "Site text",
  products: "Products",
  offers: "Offers",
  coupons: "Coupons",
  posts: "Journal",
  testimonials: "Reviews",
  videos: "Reels / videos",
  knowledge: "Assistant knowledge",
  orders: "Orders",
  users: "Customers",
  subscribers: "Subscribers",
  settings: "Settings",
  uploads: "Uploads",
  auth: "Sign-ins",
};

const ACTION_TONE: Record<string, string> = {
  create: "bg-emerald-50 text-emerald-700",
  update: "bg-blue-50 text-blue-700",
  delete: "bg-red-50 text-red-700",
  upload: "bg-violet-50 text-violet-700",
  login: "bg-bone text-muted",
};

const show = (v: unknown) => (v === undefined || v === null || v === "" ? "-" : typeof v === "string" ? v : JSON.stringify(v));
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" });

/** Who changed what, and when - every admin action on the site. */
export default function ActivityLog() {
  const [admin, setAdmin] = useState("");
  const [resource, setResource] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ logs: Log[]; total: number; admins: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const qs = new URLSearchParams(Object.entries({ admin, resource, q }).filter(([, v]) => v)).toString();
    try {
      setData(await getJSON(`/admin/audit-logs${qs ? `?${qs}` : ""}`));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [admin, resource, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <select value={admin} onChange={(e) => setAdmin(e.target.value)} className="field !h-10 !w-auto">
          <option value="">All admins</option>
          {data?.admins.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <select value={resource} onChange={(e) => setResource(e.target.value)} className="field !h-10 !w-auto">
          <option value="">Everything</option>
          {Object.entries(RESOURCES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="field !h-10 !w-60" />
        <button type="button" onClick={load} className="btn btn-ghost !h-10">
          Refresh
        </button>
        {data && <span className="self-center text-sm text-muted">{data.total} entries</span>}
      </div>

      {error && <Notice>{error}</Notice>}
      {data?.logs.length === 0 && <p className="rounded-2xl border border-line/70 bg-white p-6 text-muted">No activity yet.</p>}

      <ol className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/70 bg-white">
        {data?.logs.map((l) => {
          const n = l.changes?.length ?? 0;
          return (
            <li key={l._id} className="px-5 py-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${ACTION_TONE[l.action] ?? "bg-bone text-ink"}`}>{l.action}</span>
                <span className="font-medium">{l.admin?.name ?? l.admin?.email}</span>
                <span className="text-sm text-muted">{l.admin?.email}</span>
                <span className="ml-auto text-sm text-muted">{when(l.at)}</span>
              </div>
              <p className="mt-1.5 text-[15px]">
                <span className="text-muted">{RESOURCES[l.resource] ?? l.resource}:</span> {l.summary}
              </p>
              {n > 0 && (
                <button type="button" onClick={() => toggle(l._id)} className="mt-1 text-sm text-brand">
                  {open.has(l._id) ? "Hide" : "Show"} {n} change{n === 1 ? "" : "s"}
                </button>
              )}
              <Expand show={open.has(l._id)}>
                <table className="mt-3 w-full table-fixed text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="w-1/4 pb-1 font-medium">Field</th>
                      <th className="pb-1 font-medium">Before</th>
                      <th className="pb-1 font-medium">After</th>
                    </tr>
                  </thead>
                  <tbody className="align-top">
                    {l.changes!.map((c, i) => (
                      <tr key={i} className="border-t border-line/50">
                        <td className="break-words py-1.5 pr-3 font-mono text-xs">{c.field}</td>
                        <td className="break-words py-1.5 pr-3 text-red-700/80 line-through decoration-red-300">{show(c.from)}</td>
                        <td className="break-words py-1.5 text-emerald-800">{show(c.to)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Expand>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
