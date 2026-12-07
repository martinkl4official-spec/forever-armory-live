import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { GitCompare } from "lucide-react";

import { AppShell } from "@/components/eclipse/AppShell";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/compare")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Compare Heroes — Forever Armory" }] }),
  component: ComparePage,
});

function ComparePage() {
  const { journey } = Route.useRouteContext();
  const list = useServerFn(listMyHeroes);
  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => list(),
  });
  const roster = rosterQuery.data ?? [];
  const [leftId, setLeftId] = useState<string>("");
  const [rightId, setRightId] = useState<string>("");

  const left = useMemo(() => {
    const id = leftId || roster[0]?.id;
    return roster.find((h) => h.id === id) ?? null;
  }, [leftId, roster]);
  const right = useMemo(() => {
    const id = rightId || roster[1]?.id || roster[0]?.id;
    return roster.find((h) => h.id === id) ?? null;
  }, [rightId, roster]);

  return (
    <AppShell profile={journey.profile} active="heroes">
      <header className="mb-5">
        <p className="eclipse-kicker">Roster</p>
        <h1 className="eclipse-title flex items-center gap-2">
          <GitCompare className="size-6" aria-hidden />
          Compare
        </h1>
        <p className="eclipse-sub">Factual side-by-side stats from your saved Forever heroes.</p>
      </header>

      {roster.length < 2 ? (
        <div className="eclipse-panel text-sm text-muted-foreground">
          Save at least two heroes to compare them.
        </div>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hero A
              <select
                className="mt-1 block w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm text-foreground"
                value={left?.id ?? ""}
                onChange={(e) => setLeftId(e.target.value)}
              >
                {roster.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.firstName} {h.lastName}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hero B
              <select
                className="mt-1 block w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm text-foreground"
                value={right?.id ?? ""}
                onChange={(e) => setRightId(e.target.value)}
              >
                {roster.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.firstName} {h.lastName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <HeroCompareCard hero={left} label="A" />
            <HeroCompareCard hero={right} label="B" />
          </div>

          {left && right && (
            <ul className="eclipse-list mt-4">
              <DiffRow
                label="Level"
                a={left.level}
                b={right.level}
                better="higher"
              />
              <DiffRow
                label="Item level"
                a={left.itemLevel}
                b={right.itemLevel}
                better="higher"
              />
              <li className="eclipse-list-item text-sm">
                <span className="text-muted-foreground">Class</span>
                <span className="ml-auto text-foreground">
                  {left.className ?? "—"} vs {right.className ?? "—"}
                </span>
              </li>
              <li className="eclipse-list-item text-sm">
                <span className="text-muted-foreground">Faction</span>
                <span className="ml-auto text-foreground">
                  {left.faction ?? "—"} vs {right.faction ?? "—"}
                </span>
              </li>
            </ul>
          )}
        </>
      )}
    </AppShell>
  );
}

function HeroCompareCard({ hero, label }: { hero: Hero | null; label: string }) {
  if (!hero) return null;
  return (
    <article className="eclipse-panel">
      <p className="eclipse-kicker">Hero {label}</p>
      <h2 className="mt-1 font-display text-lg text-primary">
        {hero.firstName} {hero.lastName}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {hero.level != null ? `Level ${hero.level}` : "Level —"}
        {hero.className ? ` · ${hero.className}` : ""}
      </p>
      <p className="text-sm text-muted-foreground">
        ilvl {hero.itemLevel ?? "—"} · {hero.faction ?? "Neutral"}
      </p>
    </article>
  );
}

function DiffRow({
  label,
  a,
  b,
  better,
}: {
  label: string;
  a: number | null | undefined;
  b: number | null | undefined;
  better: "higher";
}) {
  const av = a ?? null;
  const bv = b ?? null;
  let note = "Same or unknown";
  if (av != null && bv != null && av !== bv) {
    const win = better === "higher" ? (av > bv ? "A" : "B") : av < bv ? "A" : "B";
    note = `${win} higher (${av} vs ${bv})`;
  } else if (av != null && bv != null) {
    note = `Tied at ${av}`;
  }
  return (
    <li className="eclipse-list-item text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("ml-auto text-foreground")}>{note}</span>
    </li>
  );
}
