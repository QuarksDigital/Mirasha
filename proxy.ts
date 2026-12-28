import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/*
 * Hidden admin panel.
 *  - The panel is only reachable at /<ADMIN_PATH> - a random secret segment set in the
 *    server environment (never shipped to the browser bundle; the backend reveals it only
 *    to signed-in admins).
 *  - The internal route that renders it (/panel-internal) returns 404 when requested directly.
 *  - Even at the secret path, the page renders only for sessions whose email is on the
 *    backend's ADMIN_EMAILS allow-list; every admin API call is checked server-side too.
 */
const INTERNAL = "/panel-internal";

/**
 * API requests pass through this website, so the API would see our host's address for every visitor. It gets the
 * visitor's own, signed with ADMIN_PATH (checked in backend/src/client-ip.js): it limits requests per visitor.
 */
function toApi(request: NextRequest) {
  const headers = new Headers(request.headers);
  for (const own of ["x-mirasha-client", "x-mirasha-site"]) headers.delete(own); // never one that a visitor sent
  const secret = process.env.ADMIN_PATH?.trim();
  // written by Vercel itself; elsewhere anybody could send it
  const ip = process.env.VERCEL ? (request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-real-ip"))?.split(",")[0].trim() : null;
  if (secret && ip) {
    const at = Date.now();
    headers.set("x-mirasha-client", `${ip} ${at} ${createHmac("sha256", secret).update(`client:${ip}:${at}`).digest("hex")}`);
  }
  return NextResponse.next({ request: { headers } });
}

/** "/panel%2Dinternal" opens the same page as "/panel-internal". */
function decoded(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) return toApi(request);
  const secret = process.env.ADMIN_PATH;

  const plain = decoded(pathname);
  if (plain === INTERNAL || plain.startsWith(`${INTERNAL}/`)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }

  if (secret && (pathname === `/${secret}` || pathname.startsWith(`/${secret}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = INTERNAL + pathname.slice(secret.length + 1);
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  // categories used to be /shop?category=<slug>; now each has its own page
  const category = pathname === "/shop" ? request.nextUrl.searchParams.get("category") : null;
  if (category && /^[\w-]+$/.test(category)) {
    const url = request.nextUrl.clone();
    url.pathname = `/shop/${category}`;
    url.searchParams.delete("category");
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // skip static assets and the API
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|products|brand|cursors).*)",
    // the API, which limits and logs by visitor (not uploads: large files should pass straight through)
    "/api/((?!uploads|admin/uploads).*)",
  ],
};
