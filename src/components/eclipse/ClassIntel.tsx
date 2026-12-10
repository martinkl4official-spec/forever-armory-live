/**
 * Class Intelligence — ForeverDB buffs/nerfs feed for a class.
 * Shows recent patch changes relevant to the hero's class.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, TrendingDown, TrendingUp, Minus } from "lucide-react";

import { fdbGetBuffsNerfsFn } from "@/lib/foreverdb.functions";
import type { FdbBuffNerfEntry } from "@/lib/foreverdb.functions";
import { cn } from "@/lib/utils";
import { CatalogPagination } from "@/components/intelligence/CatalogPagination";

function DirectionIcon({ direction }: { direction: FdbBuffNerfEntry["direction"] }) {
  if (direction === "buff" || direction === "new") {
    return <TrendingUp className="size-3.5 shrink-0 text-green-400" aria-label="Buff" />;
  }
  if (direction === "nerf" || direction === "removed") {
    return <TrendingDown className="size-3.5 shrink-0 text-red-400" aria-label="Nerf" />;
  }
  return <Minus className="size-3.5 shrink-0 text-muted-foreground" aria-label="Changed" />;
}

function directionLabel(d: FdbBuffNerfEntry["direction"]): string {
  switch (d) {
    case "buff":
      return "Buff";
    case "nerf":
      return "Nerf";
    case "new":
      return "New";
    case "removed":
      return "Removed";
    default:
      return "Changed";
  }
}

function directionClass(d: FdbBuffNerfEntry["direction"]): string {
  if (d === "buff" || d === "new") return "bg-green-500/15 text-green-400";
  if (d === "nerf" || d === "removed") return "bg-red-500/15 text-red-400";
  return "bg-muted text-muted-foreground";
}

interface ClassIntelProps {
  className: string;
  limit?: number;
}

export function ClassIntel({ className, limit = 15 }: ClassIntelProps) {
  const [filter, setFilter] = useState<"all" | "buff" | "nerf">("all");
  const [offset, setOffset] = useState(0);
  const getFn = useServerFn(fdbGetBuffsNerfsFn);

  const query = useQuery({
    queryKey: ["fdb-buffs-nerfs", className, filter, offset, limit],
    queryFn: () =>
      getFn({
        data: { className, limit, offset, direction: filter === "all" ? undefined : filter },
      }),
    staleTime: 60_000,
    enabled: Boolean(className),
  });

  const filtered = query.data?.ok ? query.data.entries : [];

  if (!className) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        {(["all", "buff", "nerf"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
              setOffset(0);
            }}
            className={cn(
              "eclipse-chip pressable text-[11px] capitalize",
              filter === f && "border-primary/60 bg-primary/15 text-primary",
            )}
          >
            {f === "all" ? "All changes" : f === "buff" ? "Buffs" : "Nerfs"}
          </button>
        ))}
      </div>

      {query.isLoading && (
        <p className="intel-muted flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading patch history for {className}…
        </p>
      )}

      {query.data && !query.data.ok && (
        <p className="intel-muted text-destructive">{query.data.reason}</p>
      )}

      {filtered.length === 0 && query.data?.ok && (
        <p className="intel-muted">
          No {filter === "all" ? "" : filter + " "}changes found for {className}.
        </p>
      )}
      {query.isError && (
        <p role="alert">
          Could not load class changes.{" "}
          <button className="underline" type="button" onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      )}

      <ul className="space-y-1.5">
        {filtered.map((entry, i) => (
          <li
            key={`${entry.build}-${entry.name}-${i}`}
            className="rounded-lg border border-border/40 px-3 py-2"
          >
            <div className="flex items-start gap-2">
              <DirectionIcon direction={entry.direction} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{entry.name}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px] font-medium",
                      directionClass(entry.direction),
                    )}
                  >
                    {directionLabel(entry.direction)}
                  </span>
                  <span className="text-[11px] text-muted-foreground capitalize">{entry.type}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {entry.date} · build {entry.build}
                </p>
                {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {entry.changes.map((c, ci) => (
                      <li key={ci} className="text-xs">
                        <span className="text-muted-foreground">{c.field}: </span>
                        <span className="text-red-400 line-through mr-1">{c.before}</span>
                        <span className="text-green-400">{c.after}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {entry.moreChanges > 0 && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    +{entry.moreChanges} more changes
                  </p>
                )}
              </div>
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-primary hover:text-primary/80"
                aria-label={`View ${entry.name} on ForeverDB`}
              >
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </li>
        ))}
      </ul>

      {query.data?.ok && (
        <CatalogPagination
          page={query.data.page}
          count={filtered.length}
          pageSize={limit}
          onChange={setOffset}
        />
      )}
      {filtered.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          <a
            href={`https://foreverdb.net/buffs-and-nerfs?class=${className.toLowerCase()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            Full history on ForeverDB
          </a>
        </p>
      )}
    </div>
  );
}
