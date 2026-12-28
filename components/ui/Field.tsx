// the longest text the API keeps (backend/src/validate.js, addresses.js), so nothing is cut off without a word
const LONGEST: Record<string, number> = { name: 80, email: 254, password: 200, currentPassword: 200, newPassword: 200, confirm: 200, phone: 16, altPhone: 16, line1: 200, line2: 200, city: 80, pincode: 6, label: 30 };

/** A labelled text input, used by every form on the site. */
export default function Field({ label, hint, wide, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-2 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm text-muted">{label}</span>
      <input maxLength={LONGEST[props.name ?? ""] ?? (props.type === "password" ? 200 : props.type === "tel" ? 16 : undefined)} {...props} className={`field ${props.className ?? ""}`} />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}
