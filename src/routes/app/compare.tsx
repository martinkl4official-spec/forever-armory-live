import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight } from "lucide-react";

import { AppShell } from "@/components/eclipse/AppShell";
import { ArmoryMasthead } from "@/components/eclipse/ArmoryMasthead";
import { EmptyGuide } from "@/components/eclipse/EmptyGuide";
import { LoadingLine } from "@/components/eclipse/LoadingLine";
import { Button } from "@/components/ui/button";
import { ECLIPSE_EMPTY } from "@/lib/eclipse-copy";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";

export const Route = createFileRoute("/app/compare")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Compare Heroes — Forever Armory" }] }),
  component: ComparePage,
});

const emptyRoster: Hero[] = [];

function ComparePage() {
  const { journey } = Route.useRouteContext();
  const list = useServerFn(listMyHeroes);
  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => list(),
  });
  const roster = rosterQuery.data ?? emptyRoster;
  const [leftId, setLeftId] = useState<string>("");
  const [rightId, setRightId] = useState<string>("");
  const [query, setQuery] = useState("");
  const filtered = query.trim()
    ? roster.filter((h) =>
        `${h.firstName} ${h.lastName} ${h.className ?? ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : roster;

  const left = useMemo(() => {
    const id = leftId || roster[0]?.id;
    return roster.find((h) => h.id === id) ?? null;
  }, [leftId, roster]);
  const right = useMemo(() => {
    const id = rightId || roster[1]?.id || roster[0]?.id;
    return roster.find((h) => h.id === id) ?? null;
  }, [rightId, roster]);

  const pickerOptions = (selected: Hero | null) =>
    filtered.length && selected && !filtered.some((hero) => hero.id === selected.id)
      ? [selected, ...filtered]
      : filtered.length
        ? filtered
        : roster;

  return (
    <AppShell profile={journey.profile} active="heroes" wide>
      <ArmoryMasthead
        title="Compare heroes"
        icon={ArrowLeftRight}
        scene="armory"
        className="mb-5"
      />

      {rosterQuery.isLoading ? (
        <LoadingLine label="Loading roster…" />
      ) : rosterQuery.isError ? (
        <p role="alert" className="heroes-message">
          Couldn’t load your roster.{" "}
          <button type="button" onClick={() => void rosterQuery.refetch()}>
            Try again
          </button>
        </p>
      ) : roster.length < 2 ? (
        <EmptyGuide
          title="Need two heroes"
          body={ECLIPSE_EMPTY.compareNeedTwo}
          action={
            <Button asChild size="sm" variant="hero">
              <Link to="/onboarding/hero" viewTransition>
                Add hero
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {roster.length > 4 && (
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter heroes in selects…"
              aria-label="Filter compare heroes"
              className="mb-3 h-9 w-full rounded-lg border border-border/60 bg-background/70 px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
            />
          )}
          <div className="compare-pickers">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hero A
              <select
                className="mt-1 block w-full min-h-11 rounded-md border border-border/70 bg-surface px-3 py-2 text-sm text-foreground"
                value={left?.id ?? ""}
                onChange={(e) => setLeftId(e.target.value)}
              >
                {pickerOptions(left).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.firstName} {h.lastName}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="compare-swap"
              aria-label="Swap heroes"
              onClick={() => {
                setLeftId(right?.id ?? "");
                setRightId(left?.id ?? "");
              }}
            >
              <ArrowLeftRight className="size-3.5" aria-hidden />
              <span>Swap</span>
            </Button>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hero B
              <select
                className="mt-1 block w-full min-h-11 rounded-md border border-border/70 bg-surface px-3 py-2 text-sm text-foreground"
                value={right?.id ?? ""}
                onChange={(e) => setRightId(e.target.value)}
              >
                {pickerOptions(right).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.firstName} {h.lastName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="compare-summaries">
            <HeroCompareCard hero={left} label="A" />
            <HeroCompareCard hero={right} label="B" />
          </div>

          {left && right && (
            <div className="compare-results">
              <table>
                <caption className="sr-only">Hero attributes</caption>
                <thead>
                  <tr>
                    <th scope="col">Attribute</th>
                    <th scope="col">Hero A</th>
                    <th scope="col">Hero B</th>
                  </tr>
                </thead>
                <tbody>
                  <CompareRow label="Level" a={left.level} b={right.level} />
                  <CompareRow label="Item level" a={left.itemLevel} b={right.itemLevel} />
                  <CompareRow label="Class" a={left.className} b={right.className} />
                  <CompareRow label="Race" a={left.race} b={right.race} />
                  <CompareRow label="Faction" a={left.faction} b={right.faction} />
                  <CompareRow label="Realm" a={left.realm} b={right.realm} />
                  <tr>
                    <th scope="row">Armory</th>
                    <td>
                      <Link to="/app/heroes" search={{ hero: left.id }} viewTransition>
                        {left.firstName}
                      </Link>
                    </td>
                    <td>
                      <Link to="/app/heroes" search={{ hero: right.id }} viewTransition>
                        {right.firstName}
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

function HeroCompareCard({ hero, label }: { hero: Hero | null; label: string }) {
  if (!hero) return null;
  return (
    <article className="eclipse-panel compare-summary">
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

type CompareValue = string | number | null | undefined;

function CompareRow({ label, a, b }: { label: string; a: CompareValue; b: CompareValue }) {
  const numeric = typeof a === "number" && typeof b === "number";
  return (
    <tr>
      <th scope="row">
        {label}
        {numeric && a === b && <small>Tied</small>}
      </th>
      <td data-higher={numeric && a > b}>{a ?? <small>Unavailable</small>}</td>
      <td data-higher={numeric && b > a}>{b ?? <small>Unavailable</small>}</td>
    </tr>
  );
}
