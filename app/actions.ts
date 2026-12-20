"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { API_URL } from "@/lib/config";
import { CMS_TAG } from "@/lib/api";

/**
 * Called by the inline editor after an admin saves: expires every cached API read so the
 * next render shows the new content immediately. Only works for a signed-in admin session.
 */
export async function refreshSiteContent(): Promise<{ ok: boolean }> {
  const cookie = (await cookies()).toString();
  try {
    const res = await fetch(`${API_URL}/api/auth/me`, { headers: { cookie }, cache: "no-store" });
    const me = (await res.json()) as { isAdmin?: boolean };
    if (!me.isAdmin) return { ok: false };
  } catch {
    return { ok: false };
  }
  updateTag(CMS_TAG);
  return { ok: true };
}
