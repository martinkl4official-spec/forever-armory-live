import { formatIlvl, formatLevel, plural } from "@/lib/eclipse-format";
import { summarizeRoster } from "@/lib/eclipse-roster-stats";
import type { Hero } from "@/lib/journey-types";

export function RosterFacts({ heroes }: { heroes: Hero[] }) {
  if (heroes.length < 2) return null;
  const facts = summarizeRoster(heroes);
  return (
    <section className="eclipse-panel animate-fade-up [--delay:100ms]" aria-label="Roster facts">
      <p className="eclipse-kicker">Roster facts</p>
      <h2 className="font-display text-lg text-foreground">
        Across {plural(facts.count, "hero", "heroes")}
      </h2>
      <div className="eclipse-stat-grid mt-3">
        <div className="eclipse-stat">
          <strong>{facts.avgLevel != null ? formatLevel(facts.avgLevel).replace(/^L/, "") : "—"}</strong>
          <span>Avg level</span>
        </div>
        <div className="eclipse-stat">
          <strong>{formatIlvl(facts.avgItemLevel)}</strong>
          <span>Avg ilvl</span>
        </div>
        <div className="eclipse-stat">
          <strong>{facts.factions.alliance}</strong>
          <span>Alliance</span>
        </div>
        <div className="eclipse-stat">
          <strong>{facts.factions.horde}</strong>
          <span>Horde</span>
        </div>
      </div>
      {facts.classes.length > 0 && (
        <div className="eclipse-chip-row mt-3">
          {facts.classes.slice(0, 6).map((c) => (
            <span key={c.name} className="eclipse-chip">
              {c.name} · {c.count}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
