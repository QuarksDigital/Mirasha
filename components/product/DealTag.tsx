import Icon, { type IconName } from "@/components/ui/Icon";

const TONES = {
  deal: "bg-[#cc0c39] text-white",
  best: "bg-[#c45500] text-white",
  combo: "bg-[#6b2fb3] text-white",
  coupon: "bg-[#c8f0c0] text-[#0b5a22]",
  low: "bg-[#ffe7b8] text-[#7a4a00]",
  free: "bg-[#dff1fb] text-[#075e7a]",
  done: "bg-[#dff5e4] text-[#0b6b2e]",
  off: "bg-[#ececec] text-[#555]",
} as const;
export type Tone = keyof typeof TONES;

/** Small coloured label: deals, best sellers, coupons, order status. */
export default function DealTag({ tone, icon, children, className = "" }: { tone: Tone; icon?: IconName; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold leading-none md:text-xs ${TONES[tone]} ${className}`}>
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}
