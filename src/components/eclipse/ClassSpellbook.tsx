/**
 * Class Spellbook — shows class abilities from ForeverDB.
 * Grouped by level range, filtered by name.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, ExternalLink, Loader2 } from "lucide-react";

import { fdbGetClassFn } from "@/lib/foreverdb.functions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const LEVEL_BANDS = [
  { label: "Levels 1–19", min: 1, max: 19 },
  { label: "Levels 20–39", min: 20, max: 39 },
  { label: "Levels 40–59", min: 40, max: 59 },
  { label: "Level 60", min: 60, max: 60 },
];

interface AbilityRowProps {
  name: string;
  rank: number;
  level: number;
  description: string | null;
  icon: string | null;
  spellId: number | null;
}

function AbilityRow({ name, rank, level, description, icon, spellId }: AbilityRowProps) {
  const url = spellId ? `https://www.wowhead.com/forever/spell=${spellId}` : null;

  return (
    <li className="flex items-start gap-2 rounded-lg border border-border/30 px-3 py-2">
      {icon ? (
        <img src={icon} alt="" width={28} height={28} className="rounded shrink-0 mt-0.5" />
      ) : (
        <span className="size-7 rounded bg-muted shrink-0 mt-0.5" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground">{name}</span>
          {rank > 1 && (
            <span className="text-[11px] text-muted-foreground">Rank {rank}</span>
          )}
          <span className="text-[11px] text-muted-foreground">Level {level}</span>
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{description}</p>
        )}
      </div>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-primary hover:text-primary/80 mt-0.5"
          aria-label={`${name} on Wowhead`}
        >
          <ExternalLink className="size-3.5" />
        </a>
      )}
    </li>
  );
}

interface ClassSpellbookProps {
  className: string;
  level?: number | null;
}

export function ClassSpellbook({ className, level }: ClassSpellbookProps) {
  const [filter, setFilter] = useState("");
  const [activeBand, setActiveBand] = useState(0);
  const getFn = useServerFn(fdbGetClassFn);

  const query = useQuery({
    queryKey: ["fdb-class", className],
    queryFn: () => getFn({ data: { className } }),
    staleTime: 1000 * 60 * 30,
    enabled: Boolean(className),
  });

  if (!className) return null;

  if (query.isLoading) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Spellbook</p>
        <p className="intel-muted mt-2 flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Loading {className} abilities…
        </p>
      </div>
    );
  }

  if (!query.data?.ok) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Spellbook</p>
        <p className="intel-muted mt-2">
          {query.data?.reason ?? "Could not load class abilities."}
        </p>
      </div>
    );
  }

  const { classData } = query.data;
  const abilities = classData.abilities ?? [];

  // Apply level cap filter
  const cappedAbilities = level
    ? abilities.filter((a) => a.level <= level)
    : abilities;

  // Apply text filter
  const q = filter.trim().toLowerCase();
  const filteredAbilities = q
    ? cappedAbilities.filter((a) =>
        a.name.toLowerCase().includes(q) || (a.description ?? "").toLowerCase().includes(q),
      )
    : cappedAbilities;

  // Get active band
  const band = LEVEL_BANDS[activeBand];
  const bandAbilities = band
    ? filteredAbilities.filter((a) => a.level >= band.min && a.level <= band.max)
    : filteredAbilities;

  // Auto-select most relevant band for current level
  const autoActiveBand = level
    ? Math.max(0, LEVEL_BANDS.findIndex((b) => level >= b.min && level <= b.max))
    : 0;

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-center gap-2">
        <BookOpen className="size-4 text-gold shrink-0" aria-hidden />
        <div>
          <p className="intel-kicker">Spellbook</p>
          <h2 className="intel-title text-base">
            {classData.name} abilities
          </h2>
        </div>
      </div>

      <Input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter abilities…"
        aria-label="Filter abilities"
      />

      {!filter && (
        <div className="flex flex-wrap gap-1.5">
          {LEVEL_BANDS.map((b, i) => {
            const count = filteredAbilities.filter((a) => a.level >= b.min && a.level <= b.max).length;
            return (
              <button
                key={b.label}
                type="button"
                onClick={() => setActiveBand(i)}
                className={cn(
                  "eclipse-chip pressable text-[11px]",
                  activeBand === i && "border-primary/60 bg-primary/15 text-primary",
                  level && level >= b.min && level <= b.max && activeBand !== i
                    ? "border-gold/30"
                    : "",
                )}
              >
                {b.label}
                {count > 0 && <span className="ml-1 opacity-60">({count})</span>}
              </button>
            );
          })}
        </div>
      )}

      {bandAbilities.length === 0 && (
        <p className="intel-muted">
          {filter
            ? `No abilities match "${filter}".`
            : `No abilities for ${band?.label ?? "this range"} yet.`}
        </p>
      )}

      <ul className="space-y-1 max-h-96 overflow-y-auto">
        {bandAbilities.map((a, i) => (
          <AbilityRow
            key={`${a.name}-${a.rank}-${i}`}
            name={a.name}
            rank={a.rank}
            level={a.level}
            description={a.description}
            icon={a.icon}
            spellId={a.spellId}
          />
        ))}
      </ul>

      <p className="text-[11px] text-muted-foreground">
        {filteredAbilities.length} abilities from{" "}
        <a
          href="https://foreverdb.net"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          ForeverDB.net
        </a>
        {level ? ` · filtered to level ${level}` : ""}
      </p>
    </section>
  );
}
