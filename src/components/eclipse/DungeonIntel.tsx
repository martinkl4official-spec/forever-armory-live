/**
 * Dungeon Intelligence — live ForeverDB dungeon list with loot maps.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Swords } from "lucide-react";

import { fdbGetDungeonFn, fdbListDungeonsFn } from "@/lib/foreverdb.functions";
import type { FdbDungeonDetail, FdbDungeonStub } from "@/lib/foreverdb.functions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function qualityStyle(quality: string | null | undefined): string {
  switch ((quality ?? "").toLowerCase()) {
    case "uncommon": return "text-green-500";
    case "rare": return "text-blue-400";
    case "epic": return "text-purple-400";
    case "legendary": return "text-yellow-400";
    default: return "text-muted-foreground";
  }
}

function DungeonDetail({ dungeonId }: { dungeonId: number }) {
  const getFn = useServerFn(fdbGetDungeonFn);
  const query = useQuery({
    queryKey: ["fdb-dungeon", dungeonId],
    queryFn: () => getFn({ data: { dungeonId } }),
    staleTime: 1000 * 60 * 15,
  });

  if (query.isLoading) {
    return (
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Loading loot…
      </div>
    );
  }

  if (!query.data?.ok) {
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        {query.data?.reason ?? "Could not load loot data."}
      </p>
    );
  }

  const { dungeon } = query.data;
  const allDrops: Array<{ boss: string | null; drop: (typeof dungeon.drops extends Array<infer T> ? T : { itemId: number; name: string; quality: string; qualityId: number; itemLevel: number; slot: string | null; seenInForever: boolean; url: string; boss: string | null }) }> = [];

  if (Array.isArray(dungeon.bosses)) {
    for (const boss of dungeon.bosses) {
      const drops = Array.isArray(boss.drops) ? boss.drops : [];
      for (const drop of drops) {
        allDrops.push({ boss: boss.name, drop: { ...drop, boss: boss.name } });
      }
    }
  } else if (Array.isArray(dungeon.drops)) {
    for (const drop of dungeon.drops) {
      allDrops.push({ boss: drop.boss, drop });
    }
  }

  if (!allDrops.length) {
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        Loot data not available for this instance yet.
      </p>
    );
  }

  // Group by boss
  const bosses = new Map<string, typeof allDrops>();
  for (const { boss, drop } of allDrops) {
    const key = boss ?? "Unknown boss";
    if (!bosses.has(key)) bosses.set(key, []);
    bosses.get(key)!.push({ boss, drop });
  }

  return (
    <div className="mt-2 space-y-3">
      {Array.from(bosses.entries()).map(([bossName, bossDrops]) => (
        <div key={bossName}>
          <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground uppercase">
            {bossName}
          </p>
          <ul className="space-y-0.5">
            {bossDrops.slice(0, 12).map(({ drop }) => (
              <li key={drop.itemId} className="flex items-center gap-2 text-xs">
                <span className={cn("flex-1 truncate", qualityStyle(drop.quality))}>
                  {drop.name}
                </span>
                {drop.slot && (
                  <span className="shrink-0 text-muted-foreground capitalize text-[11px]">
                    {drop.slot}
                  </span>
                )}
                {drop.itemLevel > 0 && (
                  <span className="shrink-0 text-muted-foreground text-[11px]">
                    {drop.itemLevel}
                  </span>
                )}
                {drop.seenInForever && (
                  <span
                    className="shrink-0 text-[10px] font-medium text-green-500"
                    title="Seen in Forever"
                  >
                    ✓
                  </span>
                )}
                <a
                  href={drop.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-primary hover:underline"
                  aria-label={`View ${drop.name} on ForeverDB`}
                >
                  <ExternalLink className="size-3" />
                </a>
              </li>
            ))}
            {bossDrops.length > 12 && (
              <li className="text-[11px] text-muted-foreground">
                +{bossDrops.length - 12} more drops…
              </li>
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function DungeonIntel() {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const listFn = useServerFn(fdbListDungeonsFn);

  const listQuery = useQuery({
    queryKey: ["fdb-dungeons"],
    queryFn: () => listFn(),
    staleTime: 1000 * 60 * 30,
  });

  const dungeons = listQuery.data?.ok ? listQuery.data.dungeons : [];
  const filterQ = filter.trim().toLowerCase();
  const filtered = filterQ
    ? dungeons.filter((d) => d.name.toLowerCase().includes(filterQ))
    : dungeons;

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-center gap-2">
        <Swords className="size-4 text-gold shrink-0" aria-hidden />
        <div>
          <p className="intel-kicker">Dungeons & Raids</p>
          <h2 className="intel-title text-base">Acquisition intel</h2>
        </div>
      </div>

      {listQuery.isLoading && (
        <p className="intel-muted flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading instance list…
        </p>
      )}

      {!listQuery.isLoading && dungeons.length > 0 && (
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter instances…"
          aria-label="Filter dungeons"
        />
      )}

      {listQuery.data && !listQuery.data.ok && (
        <p className="intel-muted text-destructive">{listQuery.data.reason}</p>
      )}

      <ul className="space-y-1">
        {filtered.map((d) => {
          const isExpanded = selected === d.id;
          return (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => setSelected(isExpanded ? null : d.id)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                  isExpanded
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/40 hover:border-border",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex-1 text-sm font-medium text-foreground">{d.name}</span>
                  {d.levels && (
                    <span className="text-[11px] text-muted-foreground">
                      {d.levels}
                    </span>
                  )}
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {d.type}
                  </span>
                </div>

                {isExpanded && <DungeonDetail dungeonId={d.id} />}
              </button>
            </li>
          );
        })}
        {filtered.length === 0 && !listQuery.isLoading && dungeons.length > 0 && (
          <li className="intel-muted">No instances match "{filter}".</li>
        )}
      </ul>

      <p className="text-[11px] text-muted-foreground">
        <a
          href="https://foreverdb.net"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          ForeverDB.net
        </a>{" "}
        · Loot data from Forever players · Not affiliated with Blizzard.
      </p>
    </section>
  );
}
