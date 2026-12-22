import type { Option } from "./useCategories";

/** Pick any number of options. */
export default function Choices({ options, value, onChange }: { options: Option[]; value: unknown; onChange: (v: string[]) => void }) {
  const chosen = Array.isArray(value) ? (value as string[]) : [];
  return (
    <span className="mt-2 flex flex-wrap gap-2">
      {options.map((o) => {
        const on = chosen.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? chosen.filter((x) => x !== o.value) : [...chosen, o.value])} className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>
            {o.label}
          </button>
        );
      })}
    </span>
  );
}
