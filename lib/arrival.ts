import type { SiteSettings } from "./types";

/**
 * The latest day an order placed today should arrive, worked out from the delivery line in the
 * admin settings ("Delivered in 2-5 working days") plus a day to dispatch. Null when that line has no days in it.
 */
export function arrivesBy(settings: SiteSettings): string | null {
  const m = settings.deliveryNote?.match(/(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(?:working |business )?days?/i);
  if (!m) return null;
  let left = Number(m[2] ?? m[1]) + 1;
  const day = new Date();
  while (left > 0) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() !== 0) left--;
  }
  return day.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
