import { Link } from "@tanstack/react-router";
import { History } from "lucide-react";

import { StatDelta } from "@/components/eclipse/StatDelta";
import { formatRelative } from "@/components/intelligence/intel-utils";

export function ActivityJournal({
  entries,
  heroId,
}: {
  entries: { id: string; capturedAt: string; itemLevel: number | null; label: string }[];
  heroId?: string;
}) {
  return (
    <section className="eclipse-panel">
      <div className="flex items-center gap-2">
        <History className="size-4 text-primary" aria-hidden />
        <div>
          <p className="eclipse-kicker">Journal</p>
          <h2 className="font-display text-lg text-foreground">Recent captures</h2>
        </div>
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Equipment history appears after Intelligence captures a valid snapshot.
        </p>
      ) : (
        <ul className="eclipse-list mt-3">
          {entries.map((e, index) => {
            const prev = entries[index + 1];
            const delta =
              e.itemLevel != null && prev?.itemLevel != null
                ? e.itemLevel - prev.itemLevel
                : null;
            return (
              <li key={e.id} className="eclipse-list-item text-sm">
                <span className="min-w-0 flex-1">
                  <strong className="block text-foreground">{e.label}</strong>
                  <span className="text-xs text-muted-foreground">
                    {formatRelative(e.capturedAt)}
                    {e.itemLevel != null ? ` · ilvl ${e.itemLevel}` : ""}
                  </span>
                </span>
                <StatDelta value={delta} />
              </li>
            );
          })}
        </ul>
      )}
      {heroId && (
        <Link
          to="/app/intelligence"
          search={{ tab: "gear", hero: heroId }}
          viewTransition
          className="mt-3 inline-flex text-sm font-semibold text-primary"
        >
          Open gear history
        </Link>
      )}
    </section>
  );
}
