export default function Stars({ n, className = "" }: { n: number; className?: string }) {
  const full = Math.round(n);
  return (
    <span role="img" aria-label={`${n} out of 5 stars`} className={`whitespace-nowrap text-[#e08a00] ${className}`}>
      {"★".repeat(full)}
      <span className="text-line">{"★".repeat(5 - full)}</span>
    </span>
  );
}
