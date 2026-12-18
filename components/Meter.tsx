/** An ink-framed meter, 0–100. The number is always written, so colour never carries it alone. */
export function Meter({ label, value, accent }: { label: string; value: number; accent: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-sm font-bold">
        <span>{label}</span>
        <span dir="ltr">{v}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v}
        className="h-3 border-2 border-ink bg-paper"
      >
        <div className="h-full" style={{ width: `${v}%`, background: accent }} />
      </div>
    </div>
  );
}
