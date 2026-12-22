/** A labelled text input, used by every form on the site. */
export default function Field({ label, hint, wide, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-2 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm text-muted">{label}</span>
      <input {...props} className={`field ${props.className ?? ""}`} />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}
