"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, type AccountUser, type Address } from "@/components/providers/AuthProvider";
import { useCoupons } from "@/components/cart/useCoupons";
import DealTag, { type Tone } from "@/components/product/DealTag";
import ProductRow from "@/components/product/ProductRow";
import Icon from "@/components/ui/Icon";
import CopyCode from "@/components/ui/CopyCode";
import { getJSON } from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import { orderDate, STATUS_LABEL, type CustomerOrder } from "@/lib/orders";
import { buildIndex, search } from "@/lib/semantic";
import type { Product, SiteSettings } from "@/lib/types";
import { isUploaded } from "@/lib/upload";
import AddressForm from "./AddressForm";
import { Help, MyReviews, Overview, OverviewMore, Requests } from "./AccountSections";
import { PersonalDetails, Security } from "./ProfileForms";
import Notice from "@/components/ui/Notice";
import { ask, toast } from "@/lib/feedback";
import { chooseDelivery } from "@/lib/delivery";

const TABS = [
  { id: "overview", label: "For you", icon: "home" },
  { id: "orders", label: "Your orders", icon: "box" },
  { id: "requests", label: "Returns & requests", icon: "back" },
  { id: "addresses", label: "Addresses", icon: "pin" },
  { id: "wishlist", label: "Saved for later", icon: "heart" },
  { id: "coupons", label: "Coupons", icon: "tag" },
  { id: "reviews", label: "My reviews", icon: "star" },
  { id: "profile", label: "Personal details", icon: "user" },
  { id: "security", label: "Security & privacy", icon: "shield" },
  { id: "help", label: "Help", icon: "help" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export default function AccountView({ products, settings }: { products: Product[]; settings: SiteSettings }) {
  const { user, isAdmin, adminPath, loading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const userId = user?._id;

  // the open section is part of the address, so Back from an order returns to it
  useEffect(() => {
    const open = () => {
      const at = TABS.find((t) => `#${t.id}` === window.location.hash);
      if (at) setTab(at.id);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  // on a phone the sections are one long row: bring the open one into view
  const row = useRef<HTMLDivElement>(null);
  const ready = !loading && Boolean(user);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>("[aria-selected=true]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [tab, ready]);
  const go = (id: Tab) => {
    setTab(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
  };

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/account");
  }, [loading, user, router]);

  useEffect(() => {
    if (!userId) return;
    getJSON<{ orders: CustomerOrder[] }>("/account/orders")
      .then((d) => setOrders(d.orders))
      .catch((e) => setFailed((e as Error).message));
  }, [userId]);

  if (loading || !user) return <div className="h-96 animate-pulse rounded-[36px] bg-bone" />;

  const initials = user.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return (
    <div>
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4 md:gap-6">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-xl font-semibold text-white md:h-20 md:w-20 md:text-2xl" aria-hidden>
            {initials}
          </span>
          <div className="min-w-0">
            <h1 className="headline text-4xl md:text-5xl">Hello, {user.name.split(" ")[0]}.</h1>
            <p className="mt-2 break-words text-sm text-muted md:text-base">
              {[user.email, user.phone, user.createdAt && `Member since ${new Date(user.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && adminPath && (
            <a href={`/${adminPath}`} className="btn btn-primary">
              Admin panel
            </a>
          )}
          <button type="button" onClick={() => logout().then(() => {
              toast.info("You're signed out.");
              router.push("/");
            }).catch((e) => toast.error((e as Error).message))} className="btn btn-ghost">
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-10 xl:gap-14">
        <div ref={row} className="relative -mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0" role="tablist" aria-label="My account">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => go(t.id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2 text-left text-sm font-medium lg:rounded-xl lg:px-3 lg:py-2.5 ${tab === t.id ? "bg-ink text-white" : "bg-bone lg:bg-transparent lg:hover:bg-bone"}`}
            >
              <Icon name={t.icon} className="h-5 w-5 shrink-0 opacity-75" />
              {t.label}
            </button>
          ))}
        </div>

        <div key={tab} className="fade-up mt-8 min-w-0 lg:mt-0" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
          {tab === "overview" && <Overview orders={orders} failed={failed} go={go} />}
          {tab === "orders" && <Orders orders={orders} failed={failed} products={products} />}
          {tab === "requests" && <Requests orders={orders} failed={failed} />}
          {tab === "addresses" && <Addresses user={user} />}
          {tab === "wishlist" && <Wishlist user={user} products={products.filter((p) => user.wishlist?.includes(p.slug))} settings={settings} />}
          {tab === "coupons" && <Coupons />}
          {tab === "reviews" && <MyReviews orders={orders} products={products} />}
          {tab === "profile" && <PersonalDetails user={user} />}
          {tab === "security" && <Security user={user} isAdmin={isAdmin} />}
          {tab === "help" && <Help settings={settings} />}
        </div>
      </div>
      {tab === "overview" && <OverviewMore user={user} orders={orders} products={products} settings={settings} />}
    </div>
  );
}

function Empty({ text, href = "/shop", action = "Start shopping" }: { text: string; href?: string; action?: string }) {
  return (
    <div className="rounded-[28px] bg-bone p-8">
      <p className="text-lg">{text}</p>
      <Link href={href} className="btn btn-brand mt-6">
        {action}
      </Link>
    </div>
  );
}

const SHOW = { open: ["pending_payment", "paid", "processing", "shipped"], delivered: ["delivered"], closed: ["cancelled", "refunded"] };

const TONE: Record<string, Tone> = { pending_payment: "low", paid: "free", processing: "free", shipped: "free", delivered: "done", cancelled: "off", refunded: "off" };

function Orders({ orders, failed, products }: { orders: CustomerOrder[] | null; failed: string | null; products: Product[] }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<keyof typeof SHOW | "all">("all");
  // by meaning too: "hair" finds an order with rosemary oil in it
  const index = useMemo(
    () => buildIndex((orders ?? []).map((o) => ({ key: o._id, fields: [[o.items.map((i) => i.name).join(" "), 3], [o.items.map((i) => products.find((p) => p.slug === i.slug)).map((p) => (p ? [p.tagline, ...p.tags, ...p.benefits].join(" ") : "")).join(" "), 2]] as [string, number][] }))),
    [orders, products]
  );
  if (failed) return <Notice>{failed}</Notice>;
  if (!orders) return <div className="h-40 animate-pulse rounded-[28px] bg-bone" />;
  if (!orders.length) return <Empty text="No orders yet." />;
  const needle = q.trim().toLowerCase();
  const meant = new Set(needle ? search(index, needle).map((r) => r.key) : []);
  const shown = orders.filter((o) => (show === "all" || SHOW[show].includes(o.status)) && (!needle || meant.has(o._id) || o.orderNumber.toLowerCase().includes(needle)));
  return (
    <>
    <div className="mb-5 flex flex-wrap gap-3">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by product or order number" aria-label="Search orders" className="field !h-11 min-w-0 flex-1 basis-60" />
      <select value={show} onChange={(e) => setShow(e.target.value as keyof typeof SHOW | "all")} aria-label="Filter orders" className="field !h-11 !w-auto">
        <option value="all">All orders</option>
        <option value="open">On the way</option>
        <option value="delivered">Delivered</option>
        <option value="closed">Cancelled and refunded</option>
      </select>
    </div>
    {!shown.length && <p className="text-muted">No orders match.</p>}
    <ul className="space-y-4">
      {shown.map((o) => (
        <li key={o._id}>
          <Link href={`/account/orders/${o._id}`} className="block rounded-[28px] bg-bone p-6 transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] md:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="font-semibold">Order {o.orderNumber}</p>
              <DealTag tone={TONE[o.status] ?? "off"} icon={o.status === "delivered" ? "box" : ["paid", "processing", "shipped"].includes(o.status) ? "truck" : undefined}>{STATUS_LABEL[o.status] ?? o.status}</DealTag>
            </div>
            <p className="mt-1 text-sm text-muted">
              {orderDate(o.createdAt)} · {formatPrice(o.total)}
            </p>
            <div className="mt-4 flex items-center gap-3">
              {o.items.slice(0, 4).map(
                (i, n) =>
                  i.image && (
                    <span key={n} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                      <Image src={i.image} unoptimized={isUploaded(i.image)} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                  )
              )}
              <span className="min-w-0 text-sm">
                <span className="line-clamp-2">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</span>
                <span className="text-brand">{o.shipments.length ? "Track order" : "View details"} ›</span>
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
    </>
  );
}

function Addresses({ user }: { user: AccountUser }) {
  const { update, saveAddress } = useAuth();
  const list = user.addresses ?? [];
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(a: Address, at: number | "new") {
    const id = at === "new" ? await saveAddress(a) : a.id;
    // only one can be the default
    if (at !== "new") await update({ addresses: list.map((x, i) => (i === at ? a : a.isDefault ? { ...x, isDefault: false } : x)) });
    if (a.isDefault && id) chooseDelivery({ addressId: id });
    setEditing(null);
    toast.success("Address saved.");
  }
  const run = (addresses: Address[], done: string) =>
    update({ addresses })
      .then(() => {
        setError(null);
        toast.success(done);
      })
     .catch((e) => setError((e as Error).message));

  if (editing !== null) {
    return (
      <div className="fade-up max-w-2xl rounded-[28px] bg-bone p-6 md:p-8">
        <h2 className="mb-6 text-xl font-semibold tracking-tight">{editing === "new" ? "New address" : "Edit address"}</h2>
        <AddressForm address={editing === "new" ? undefined : list[editing]} name={user.name} phone={user.phone} onSave={(a) => save(a, editing)} onCancel={() => setEditing(null)} />
      </div>
    );
  }
  return (
    <div>
      {error && <Notice className="mb-4">{error}</Notice>}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((a, i) => (
          <div key={a.id ?? i} className="flex flex-col justify-between rounded-[28px] bg-bone p-6 text-sm">
            <div>
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold">{a.name || user.name}</span>
                {a.label && <span className="rounded-full bg-white px-2.5 py-0.5 text-xs">{a.label}</span>}
                {a.isDefault && <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-brand">Default</span>}
              </p>
              <p className="mt-2 leading-relaxed text-muted">
                {[a.line1, a.line2].filter(Boolean).join(", ")}
                <br />
                {a.city}, {a.state} {a.pincode}
                {(a.phone || user.phone) && (
                  <>
                    <br />
                    {a.phone || user.phone}
                  </>
                )}
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-brand">
              <button type="button" onClick={() => setEditing(i)} className="hover:underline">
                Edit
              </button>
              {!a.isDefault && (
                <button type="button" onClick={() => run(list.map((x, n) => ({ ...x, isDefault: n === i })), "Default address changed.").then(() => a.id && chooseDelivery({ addressId: a.id }))} className="hover:underline">
                  Make default
                </button>
              )}
              <button type="button" onClick={async () => (await ask({ title: "Remove this address?", text: `${a.line1}, ${a.city} ${a.pincode}`, yes: "Remove", danger: true })) && run(list.filter((_, n) => n !== i), "Address removed.")} className="text-muted hover:underline">
                Remove
              </button>
            </div>
          </div>
        ))}
        {list.length < 10 && (
          <button type="button" onClick={() => setEditing("new")} className="flex min-h-40 items-center justify-center rounded-[28px] border border-dashed border-line text-brand hover:border-brand">
            + Add a new address
          </button>
        )}
      </div>
    </div>
  );
}

function Wishlist({ user, products, settings }: { user: AccountUser; products: Product[]; settings: SiteSettings }) {
  const { update } = useAuth();
  if (!products.length) return <Empty text="Nothing saved yet. Tap the heart on a product to keep it here." action="Browse products" />;
  return (
    <ul className="divide-y divide-line/70 rounded-[24px] border border-line/70 bg-white px-5 md:px-7">
      {products.map((p) => (
        <ProductRow key={p.slug} product={p} settings={settings} onRemove={() => update({ wishlist: (user.wishlist ?? []).filter((s) => s !== p.slug) }).then(() => toast.info(`${p.name} removed from your saved items.`), (e) => toast.error((e as Error).message))} />
      ))}
    </ul>
  );
}

function Coupons() {
  const coupons = useCoupons();
  if (!coupons) return <div className="h-40 animate-pulse rounded-[28px] bg-bone" />;
  if (!coupons.length) return <Empty text="No coupons right now." action="Browse products" />;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {coupons.map((c) => (
        <li key={c.code} className="flex flex-col items-start justify-between gap-4 rounded-[24px] border border-dashed border-[#3a9a52] bg-[#effaf0] p-6">
          <p className="flex gap-3 font-medium text-[#0b5a22]">
            <Icon name="tag" className="mt-0.5 h-5 w-5 shrink-0" />
            {c.description}
          </p>
          <CopyCode code={c.code} />
        </li>
      ))}
    </ul>
  );
}
