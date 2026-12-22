import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { CMS_TAG } from "@/lib/api";

/**
 * Called by the backend when something changed outside the admin panel (in Shopify), so the
 * cached pages are rebuilt on the next visit. Signed with ADMIN_PATH, which both sides have.
 */
export async function POST(request: Request) {
  const secret = process.env.ADMIN_PATH?.trim();
  const at = request.headers.get("x-mirasha-time") ?? "";
  const given = Buffer.from(request.headers.get("x-mirasha-signature") ?? "", "hex");
  const expected = secret ? createHmac("sha256", secret).update(`revalidate:${at}`).digest() : null;
  const fresh = Math.abs(Date.now() - Number(at)) < 5 * 60 * 1000;
  if (!expected || !fresh || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  revalidateTag(CMS_TAG, { expire: 0 });
  return Response.json({ ok: true });
}
