"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import Field from "@/components/ui/Field";
import { getJSON, postJSON } from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import { orderDate, REQUEST_LABEL, REQUEST_STATUS, STATUS_LABEL, type CustomerOrder } from "@/lib/orders";
import type { Product, SiteSettings } from "@/lib/types";
import { isUploaded } from "@/lib/upload";
import Notice from "@/components/ui/Notice";
import { toast } from "@/lib/feedback";
import { Expand } from "@/components/ui/Motion";

const STEPS = [
  { id: "paid", label: "Order placed" },
  { id: "processing", label: "Being packed" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
];
const REASONS: Record<string, string[]> = {
  cancel: ["Ordered by mistake", "Found a better price", "Delivery takes too long", "Want to change the address or items", "Other"],
  return: ["Arrived damaged", "Wrong item received", "Item missing", "No longer needed (unopened)", "Other"],
};
const SHIPMENT: Record<string, string> = { in_transit: "On its way", out_for_delivery: "Out for delivery", delivered: "Delivered", attempted_delivery: "Delivery attempted", failure: "Delivery problem", confirmed: "Ready to ship", label_printed: "Ready to ship" };

export default function OrderView({ settings, products }: { settings: SiteSettings; products: Product[] }) {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const { add } = useCart();
  const router = useRouter();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = user?._id;

  useEffect(() => {
    if (!loading && !userId) router.replace(`/login?next=${encodeURIComponent(`/account/orders/${id}`)}`);
    if (!userId) return;
    getJSON<{ order: CustomerOrder }>(`/account/orders/${encodeURIComponent(id)}`)
      .then((r) => setOrder(r.order))
      .catch((e) => setError((e as Error).message));
  }, [loading, userId, id, router]);

  if (error) {
    return (
      <div>
        <p className="text-xl">{error}</p>
        <Link href="/account" className="btn btn-brand mt-6">
          Back to my orders
        </Link>
      </div>
    );
  }
  if (!order) return <div className="h-96 animate-pulse rounded-[36px] bg-bone" />;

  const o = order;
  const a = o.shippingAddress;
  const reached = STEPS.findIndex((s) => s.id === o.status);
  const when = (status: string) => (status === "paid" ? o.createdAt : o.timeline.find((t) => t.status === status)?.at);
  const again = o.items.filter((i) => i.available);

  function buyAgain() {
    for (const i of again) {
      const p = products.find((x) => x.slug === i.slug);
      const v = p?.variants.find((x) => x.sku === i.sku);
      if (p && v) add({ slug: p.slug, sku: v.sku, name: p.name, label: v.label, price: v.price, mrp: v.mrp, image: p.images[0] }, i.quantity);
    }
  }

  return (
    <div>
      <Link href="/account#orders" className="text-sm text-brand hover:underline print:hidden">
        ‹ My orders
      </Link>
      <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="headline text-4xl md:text-5xl">Order {o.orderNumber}</h1>
          <p className="mt-3 text-muted">
            Placed on {orderDate(o.createdAt)} · {STATUS_LABEL[o.status] ?? o.status}
          </p>
          {o.paymentReference && <p className="mt-1 text-sm text-muted">Payment reference {o.paymentReference}</p>}
        </div>
        <div className="flex flex-wrap gap-3 print:hidden">
          {again.length > 0 && (
            <button type="button" onClick={buyAgain} className="btn btn-brand !h-11">
              Buy again
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="btn btn-ghost !h-11">
            Print receipt
          </button>
        </div>
      </div>

      {reached >= 0 && (
        <ol className="mt-10 grid grid-cols-4 gap-2 print:hidden" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s.id} aria-current={i === reached ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${i <= reached ? "bg-brand" : "bg-line"}`} />
              <span className={`mt-2 block text-xs sm:text-sm ${i <= reached ? "font-medium" : "text-muted"}`}>{s.label}</span>
              {i <= reached && when(s.id) && <span className="block text-xs text-muted">{orderDate(when(s.id)!)}</span>}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_22rem] lg:gap-10">
        <div className="space-y-6">
          {o.shipments.map((s, i) => (
            <section key={i} className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-brand-soft p-6 print:hidden">
              <div>
                <p className="font-semibold">{(s.status && SHIPMENT[s.status]) || "On its way"}</p>
                <p className="mt-1 text-sm text-muted">{[s.company, s.number && `Tracking number ${s.number}`].filter(Boolean).join(" · ") || "Tracking details will appear here."}</p>
              </div>
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="btn btn-brand !h-11">
                  Track parcel
                </a>
              )}
            </section>
          ))}

          <section className="rounded-[28px] border border-line/70">
            <ul className="divide-y divide-line/70">
              {o.items.map((i) => (
                <li key={i.sku + i.name} className="p-5">
                  <div className="flex gap-4">
                    {i.image && (
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-bone">
                        <Image src={i.image} unoptimized={isUploaded(i.image)} alt="" fill sizes="80px" className="object-cover" />
                      </span>
                    )}
                    <div className="flex flex-1 flex-wrap justify-between gap-2">
                      <div>
                        {i.slug ? (
                          <Link href={`/products/${i.slug}`} className="font-medium hover:underline">
                            {i.name}
                          </Link>
                        ) : (
                          <p className="font-medium">{i.name}</p>
                        )}
                        <p className="text-sm text-muted">
                          {[i.label, `Qty ${i.quantity}`, `${formatPrice(i.unitPrice)} each`].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <p className="font-medium">{formatPrice(i.lineTotal)}</p>
                    </div>
                  </div>
                  {["paid", "processing", "shipped", "delivered"].includes(o.status) && i.slug && <ReviewForm slug={i.slug} name={i.name} />}
                </li>
              ))}
            </ul>
          </section>

          <Requests order={o} onChange={setOrder} settings={settings} />
        </div>

        <aside className="h-fit space-y-6 rounded-[28px] bg-bone p-6 text-sm md:p-7">
          <dl className="space-y-2.5">
            <Row k="Subtotal" v={formatPrice(o.subtotal)} />
            {o.discount > 0 && <Row k={`Coupon ${o.coupon?.code ?? ""}`} v={`−${formatPrice(o.discount)}`} />}
            <Row k="Delivery" v={o.shipping ? formatPrice(o.shipping) : "Free"} />
            <div className="flex items-baseline justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatPrice(o.total)}</dd>
            </div>
            <p className="text-xs text-muted">Inclusive of GST</p>
          </dl>
          <div>
            <p className="font-semibold">Payment</p>
            <p className="mt-1 text-muted first-letter:uppercase">{[o.payment.method, o.payment.status.replace(/_/g, " ")].filter(Boolean).join(" · ")}</p>
          </div>
          {a?.line1 && (
            <div>
              <p className="font-semibold">Delivery address</p>
              <p className="mt-1 leading-relaxed text-muted">
                {o.customer.name}
                <br />
                {[a.line1, a.line2].filter(Boolean).join(", ")}
                <br />
                {[a.city, a.state, a.pincode].filter(Boolean).join(", ")}
                {o.customer.phone && (
                  <>
                    <br />
                    {o.customer.phone}
                  </>
                )}
              </p>
            </div>
          )}
          <div className="hidden print:block">
            <p className="font-semibold">Sold by</p>
            <p className="mt-1 text-muted">{[settings.businessName || "Mirasha", settings.businessAddress, settings.supportEmail].filter(Boolean).join(", ")}</p>
            <p className="mt-2 text-xs text-muted">This is an order receipt, not a tax invoice.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-muted">{k}</dt>
    <dd>{v}</dd>
  </div>
);

function Requests({ order, onChange, settings }: { order: CustomerOrder; onChange: (o: CustomerOrder) => void; settings: SiteSettings }) {
  const [type, setType] = useState<"cancel" | "return" | "help" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = (t: string) => order.requests.some((r) => r.type === t && r.status === "open");
  const options = [
    { id: "cancel" as const, label: "Cancel order", show: order.can.cancel && !open("cancel") },
    { id: "return" as const, label: "Return or replace", show: order.can.return && !open("return") },
    { id: "help" as const, label: "Get help with this order", show: !open("help") },
  ].filter((x) => x.show);

  return (
    <section className="rounded-[28px] border border-line/70 p-6 print:hidden">
      <h2 className="text-lg font-semibold tracking-tight">Need something?</h2>
      {order.requests.length > 0 && (
        <ul className="mt-4 space-y-3">
          {order.requests.map((r) => (
            <li key={r.id} className="rounded-2xl bg-bone p-4 text-sm">
              <p className="font-medium">
                {REQUEST_LABEL[r.type]} request · <span className="text-brand">{REQUEST_STATUS[r.status] ?? r.status}</span>
              </p>
              <p className="mt-1 text-muted">{[orderDate(r.at), r.reason, r.message].filter(Boolean).join(" · ")}</p>
              {r.reply && <p className="mt-2">Our reply: {r.reply}</p>}
            </li>
          ))}
        </ul>
      )}
      <Expand show={type !== null}>
        {type && (
        <form
          className="mt-5 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError(null);
            try {
              const r = await postJSON<{ order: CustomerOrder }>(`/account/orders/${order._id}/requests`, { type, reason: f.get("reason") ?? "", message: f.get("message") ?? "" });
              onChange(r.order);
              setType(null);
              toast.success("Request sent. We'll reply here.");
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {REASONS[type] && (
            <label className="flex flex-col gap-2 text-sm text-muted">
              Reason
              <select name="reason" required defaultValue="" className="field text-ink">
                <option value="" disabled>
                  Choose a reason
                </option>
                {REASONS[type].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-2 text-sm text-muted">
            {type === "help" ? "How can we help?" : "Anything we should know? (optional)"}
            <textarea name="message" required={type === "help"} rows={3} maxLength={1000} className="field !h-auto py-3 text-ink" />
          </label>
          {error && <Notice>{error}</Notice>}
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className="btn btn-brand !h-11">
              {busy ? "Sending…" : "Send request"}
            </button>
            <button type="button" onClick={() => setType(null)} className="btn btn-ghost !h-11">
              Close
            </button>
          </div>
        </form>
        )}
      </Expand>
      {!type && (
        <div className="fade-up mt-5 flex flex-wrap gap-3">
          {options.map((x) => (
            <button key={x.id} type="button" onClick={() => setType(x.id)} className="btn btn-ghost !h-11">
              {x.label}
            </button>
          ))}
          {settings.whatsappNumber && (
            <a href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(`Hi Mirasha! I have a question about order ${order.orderNumber}.`)}`} target="_blank" rel="noreferrer" className="btn btn-ghost !h-11">
              WhatsApp us
            </a>
          )}
        </div>
      )}
    </section>
  );
}

function ReviewForm({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, setState] = useState<{ done?: boolean; error?: string }>({});

  if (state.done) return <Notice tone="success" className="mt-4">Thank you! Your review will appear once we&apos;ve checked it.</Notice>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 text-sm text-brand hover:underline print:hidden">
        Write a review
      </button>
    );
  }
  return (
    <form
      className="fade-up mt-4 space-y-3 rounded-2xl bg-bone p-4 print:hidden"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          await postJSON("/account/reviews", { slug, rating, title: f.get("title"), text: f.get("text") });
          setState({ done: true });
        } catch (err) {
          setState({ error: (err as Error).message });
        }
      }}
    >
      <div role="radiogroup" aria-label={`Your rating of ${name}`} className="flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className={n <= rating ? "text-gold" : "text-line"}>
            ★
          </button>
        ))}
      </div>
      <Field name="title" label="Title (optional)" maxLength={120} />
      <label className="flex flex-col gap-2 text-sm text-muted">
        Your review
        <textarea name="text" required minLength={5} maxLength={2000} rows={3} className="field !h-auto py-3 text-ink" />
      </label>
      {state.error && <Notice>{state.error}</Notice>}
      <button type="submit" className="btn btn-brand !h-10">
        Send review
      </button>
    </form>
  );
}
