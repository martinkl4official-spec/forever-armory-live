import { cn } from "@/lib/utils";

/** Compact factual progress ring (0–1). No invented scores. */
export function ProgressRing({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, value));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden>
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="color-mix(in oklab, var(--border) 70%, transparent)"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 24 24)"
        />
        <text
          x="24"
          y="26"
          textAnchor="middle"
          className="fill-foreground"
          style={{ fontSize: "10px", fontWeight: 700 }}
        >
          {Math.round(clamped * 100)}%
        </text>
      </svg>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
