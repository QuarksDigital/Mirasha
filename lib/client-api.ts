// Browser-side API calls go to same-origin /api/*, which next.config.ts rewrites to the
// backend. Same origin means the httpOnly session cookie is sent automatically.

const OFFLINE = "We can't reach the server right now. Please check your connection and try again in a moment.";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw Object.assign(new Error(OFFLINE), { status: 0 });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // No JSON body = the API itself didn't answer (down, restarting, or not deployed) - the
    // proxy's bare 404/500/502 would otherwise surface as a confusing "Not found" / "Request failed".
    const message = data?.error ?? (res.status >= 500 || res.status === 404 ? OFFLINE : "Something went wrong. Please try again.");
    throw Object.assign(new Error(message), { status: res.status, code: data?.code as string | undefined });
  }
  // any admin change: expire the storefront's cached data so it shows up right away
  if (method !== "GET" && path.startsWith("/admin/")) await import("@/app/actions").then((m) => m.refreshSiteContent()).catch(() => {});
  return (data ?? {}) as T;
}

/** What the API reports about a product change that was also sent to Shopify. */
export type ShopifyResult = { shopify?: { ok: boolean; error?: string } };
export const shopifyWarning = (r: ShopifyResult) =>
  r.shopify && !r.shopify.ok ? `Saved on the website, but Shopify hasn't got this change yet. ${r.shopify.error ?? ""} It will be tried again every few minutes.` : null;

/** Prices and stock as the editor loaded them, so an unrelated edit can't overwrite newer ones. */
export const variantsOf = (doc: Record<string, unknown> | null | undefined) =>
  Array.isArray(doc?.variants) ? { baseVariants: Object.fromEntries((doc.variants as { sku: string; price: number; mrp: number; stock: number }[]).map(({ sku, price, mrp, stock }) => [sku, { price, mrp, stock }])) } : {};

export const getJSON = <T>(path: string) => request<T>("GET", path);
export const postJSON = <T>(path: string, body: unknown) => request<T>("POST", path, body);
export const putJSON = <T>(path: string, body: unknown) => request<T>("PUT", path, body);
export const patchJSON = <T>(path: string, body: unknown) => request<T>("PATCH", path, body);
export const deleteJSON = <T>(path: string) => request<T>("DELETE", path);
