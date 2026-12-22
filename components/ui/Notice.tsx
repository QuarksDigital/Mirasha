import type { Tone } from "@/lib/feedback";

export const TONES: Record<Tone, { box: string; dot: string; mark: string }> = {
  success: { box: "border-[#b5e2c0] bg-[#ecf9ef] text-[#0b5a22]", dot: "bg-[#1f9d47]", mark: "m7 12.500 3.200 3.200L17 9" },
  error: { box: "border-[#f5c2c2] bg-[#fdeeee] text-[#a01212]", dot: "bg-[#d92d2d]", mark: "m8.500 8.500 7 7m0-7-7 7" },
  warning: { box: "border-[#f3d79a] bg-[#fff6e0] text-[#7a4a00]", dot: "bg-[#e09a12]", mark: "M12 7v6m0 3.500v.010" },
  info: { box: "border-[#b9ddec] bg-[#e8f6fb] text-[#075e7a]", dot: "bg-[#0a7ea4]", mark: "M12 11v6m0-9.500v.010" },
};

export function ToneMark({ tone, className = "h-5 w-5" }: { tone: Tone; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full text-white ${TONES[tone].dot} ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
        <path d={TONES[tone].mark} />
      </svg>
    </span>
  );
}

/** A message inside a page or form, coloured by what it means. */
export default function Notice({ tone = "error", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`fade-up flex items-start gap-2.5 rounded-xl border p-3 text-left text-sm font-medium leading-snug ${TONES[tone].box} ${className}`}>
      <ToneMark tone={tone} />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
