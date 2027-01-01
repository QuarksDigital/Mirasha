// Counting visits. Every event goes to our own API (backend/src/visits.js), which only adds to daily numbers. It
// also goes to Google Analytics, when an admin has entered an ID under Settings. Admins are never counted.

import { SITE_URL } from "./config";

export type TrackItem = { slug: string; name: string; label?: string; price: number; quantity?: number };

// The only addresses that are ever sent. Orders become "/account", and the address of the admin panel is not here.
const PAGE = /^\/(shop(\/[\w-]{1,80})?|products\/[\w-]{1,120}|offers|blog(\/[\w-]{1,120})?|about|faq|contact|cart|checkout|login|account|policies\/[a-z]{1,20})?$/;
const DAY_KEY = "mirasha-visit-day";
const GA_ID = /^G-[A-Z0-9]{4,16}$/;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let on = false; // only after we know that the visitor isn't an admin
let gaId = "";
let lastPage = "";

export const publicPath = (pathname: string) => {
  const path = pathname.startsWith("/account/") ? "/account" : pathname;
  return PAGE.test(path) ? path : null;
};

// Only the real website reports to Google, not a copy on someone's computer or a preview address.
const bare = (host: string) => host.replace(/^www\./, "");
const isLive = () => bare(window.location.hostname) === bare(new URL(SITE_URL).hostname);

/** Switches counting on for visitors and off for admins. */
export function setTracking(visitor: boolean, id?: string) {
  on = visitor;
  gaId = id && GA_ID.test(id) && isLive() ? id : "";
  if (gaId) (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = !visitor; // Google's own off switch
}

function send(body: Record<string, unknown>) {
  // keepalive: also arrives when the visitor leaves the page at that moment
  fetch("/api/visit", { method: "POST", keepalive: true, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
}

/** Google's script, loaded with the first page that is counted. No advertising, and not for people who ask not to be followed. */
function google() {
  if (!gaId || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return null;
  if (!window.gtag) {
    window.dataLayer = [];
    window.gtag = function gtag() {
      // Google's script wants the arguments object itself, not an array
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", gaId, { send_page_view: false, allow_google_signals: false });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.append(s);
  }
  return window.gtag;
}

/** A page was opened. */
export function trackPage(pathname: string) {
  const path = publicPath(pathname);
  if (!on || !path || path === lastPage) return;
  const cameFrom = lastPage;
  lastPage = path;

  const query = new URLSearchParams(window.location.search);
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  let first = false;
  try {
    first = localStorage.getItem(DAY_KEY) !== day;
    if (first) localStorage.setItem(DAY_KEY, day);
  } catch {
    // storage is switched off: the page counts, the visitor doesn't
  }
  let from = "";
  if (first) {
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : "";
      from = query.get("utm_source")?.slice(0, 80) || (host === window.location.hostname ? "" : host);
    } catch {}
  }
  send({ event: "view", path, first, from, phone: window.matchMedia("(max-width: 767px)").matches });

  const gtag = google();
  if (!gtag) return;
  // campaign names are for Google, everything else in the address is not
  const campaign = new URLSearchParams([...query].filter(([k]) => /^utm_\w+$/.test(k) || k === "gclid")).toString();
  gtag("set", { page_location: window.location.origin + path + (campaign ? `?${campaign}` : ""), page_referrer: cameFrom ? window.location.origin + cameFrom : document.referrer });
  gtag("event", "page_view");
}

const forGoogle = (items: TrackItem[]) => ({
  currency: "INR",
  value: items.reduce((n, i) => n + i.price * (i.quantity ?? 1), 0),
  items: items.map((i) => ({ item_id: i.slug, item_name: i.name, item_variant: i.label, price: i.price, quantity: i.quantity ?? 1 })),
});

export function trackProduct(item: TrackItem) {
  if (on) google()?.("event", "view_item", forGoogle([item]));
}
export function trackCart(item: TrackItem) {
  if (!on) return;
  send({ event: "cart", slug: item.slug });
  google()?.("event", "add_to_cart", forGoogle([item]));
}
export function trackCheckout(items: TrackItem[]) {
  if (!on) return;
  send({ event: "checkout" });
  google()?.("event", "begin_checkout", forGoogle(items));
}
export function trackSearch(q: string) {
  if (!on || q.length < 2) return;
  send({ event: "search", q });
  if (!q.includes("@") && !/\d{6}/.test(q.replace(/[\s-]/g, ""))) google()?.("event", "search", { search_term: q.slice(0, 60) });
}
