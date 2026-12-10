import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { fdbGetDungeonFn, fdbListDungeonsFn } from "@/lib/foreverdb.functions";
import type { FdbDungeonDrop, FdbDungeonStub } from "@/lib/intelligence/providers/foreverdb-api";
import { Input } from "@/components/ui/input";
import { CatalogPagination } from "@/components/intelligence/CatalogPagination";

const LOOT_PAGE = 20;
const itemUrl = (id: number) => `https://foreverdb.net/item/${id}`;
function displayLevels(instance: FdbDungeonStub) {
  return instance.levelRange?.length === 2
    ? `Levels ${instance.levelRange.join("–")}`
    : instance.level != null
      ? `Level ${instance.level}`
      : null;
}

function LootResults({ entries }: { entries: FdbDungeonDrop[] }) {
  const [offset, setOffset] = useState(0);
  const visible = entries.slice(offset, offset + LOOT_PAGE);
  return (
    <>
      <ul className="catalog-list">
        {visible.map((drop) => (
          <li key={drop.itemId}>
            <a
              className="catalog-list-action"
              href={itemUrl(drop.itemId)}
              target="_blank"
              rel="noreferrer"
            >
              {drop.icon && (
                <img
                  src={drop.icon}
                  width={32}
                  height={32}
                  alt=""
                  loading="lazy"
                  className="size-8 rounded"
                />
              )}
              <span>
                <strong>{drop.name}</strong>
                <small>
                  {[
                    drop.quality,
                    drop.itemLevel ? `Item level ${drop.itemLevel}` : null,
                    drop.slot,
                    drop.dropChancePercent != null ? `${drop.dropChancePercent}%` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                {drop.sourceNote && <small>{drop.sourceNote}</small>}
              </span>
              <ArrowUpRight size={15} aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      <CatalogPagination
        page={{
          offset,
          total: entries.length,
          nextOffset: offset + LOOT_PAGE < entries.length ? offset + LOOT_PAGE : null,
        }}
        count={visible.length}
        pageSize={LOOT_PAGE}
        onChange={setOffset}
      />
    </>
  );
}

function DungeonDetail({ dungeonId }: { dungeonId: number }) {
  const load = useServerFn(fdbGetDungeonFn);
  const query = useQuery({
    queryKey: ["fdb-dungeon", dungeonId],
    queryFn: () => load({ data: { dungeonId } }),
    staleTime: 60_000,
  });
  const [selectedGroup, setSelectedGroup] = useState("");
  if (query.isPending)
    return (
      <p className="catalog-note" role="status">
        Loading loot…
      </p>
    );
  if (!query.data?.ok)
    return (
      <p className="catalog-note" role="alert">
        {query.data?.reason ?? "Could not load loot."}{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );

  const { dungeon } = query.data;
  const groups = dungeon.bosses
    .filter((boss) => boss.loot?.length)
    .map((boss, index) => ({ id: `boss-${index}`, name: boss.name, entries: boss.loot ?? [] }));
  if (dungeon.trashLoot?.length)
    groups.push({ id: "trash", name: "Other creatures", entries: dungeon.trashLoot });
  const summary = dungeon.notableLoot ?? [];
  const active = selectedGroup || (summary.length ? "summary" : (groups[0]?.id ?? ""));
  const chosen = groups.find((group) => group.id === active);
  const bossNames = dungeon.bosses.map((boss) => boss.name);
  return (
    <div className="catalog-dungeon-detail">
      {bossNames.length > 0 && <p className="catalog-note">{bossNames.join(" · ")}</p>}
      {(groups.length > 0 || summary.length > 0) && (
        <label className="catalog-toolbar">
          <span className="sr-only">Loot source</span>
          <select
            aria-label="Loot source"
            value={active}
            onChange={(event) => setSelectedGroup(event.target.value)}
          >
            {summary.length > 0 && <option value="summary">Notable loot</option>}
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name} ({group.entries.length})
              </option>
            ))}
          </select>
        </label>
      )}
      {active === "summary" && (
        <ul className="catalog-list">
          {summary.map((drop) => (
            <li key={drop.itemId}>
              <a
                className="catalog-list-action"
                href={itemUrl(drop.itemId)}
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <strong>{drop.name}</strong>
                  {drop.why?.length ? <small>{drop.why.join(" · ")}</small> : null}
                </span>
                <ArrowUpRight size={15} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
      {chosen && <LootResults key={chosen.id} entries={chosen.entries} />}
      {!active && <p className="catalog-note">ForeverDB has no loot records for this instance.</p>}
      <a className="catalog-inline-action" href={dungeon.url} target="_blank" rel="noreferrer">
        Instance guide on ForeverDB <ArrowUpRight size={15} aria-hidden />
      </a>
    </div>
  );
}

export function DungeonIntel() {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const load = useServerFn(fdbListDungeonsFn);
  const query = useQuery({ queryKey: ["fdb-dungeons"], queryFn: () => load(), staleTime: 60_000 });
  const dungeons = query.data?.ok ? query.data.dungeons : [];
  const visible = dungeons.filter((dungeon) =>
    dungeon.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <section className="space-y-3" aria-label="Instance loot">
      {query.isPending && <p role="status">Loading instances…</p>}
      {query.data?.ok === false && <p role="alert">{query.data.reason}</p>}
      {query.isError && (
        <p role="alert">
          Could not load instances.{" "}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {dungeons.length > 0 && (
        <Input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter dungeons and raids…"
          aria-label="Filter dungeons"
        />
      )}
      <ul className="catalog-list">
        {visible.map((dungeon) => {
          const open = selected === dungeon.id;
          return (
            <li key={dungeon.id}>
              <button
                type="button"
                className="catalog-list-action"
                aria-expanded={open}
                onClick={() => setSelected(open ? null : dungeon.id)}
              >
                <span>
                  <strong>{dungeon.name}</strong>
                  <small>
                    {[
                      dungeon.kind,
                      displayLevels(dungeon),
                      dungeon.players ? `${dungeon.players} players` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <ChevronDown size={16} aria-hidden />
              </button>
              {open && <DungeonDetail dungeonId={dungeon.id} />}
            </li>
          );
        })}
      </ul>
      {query.data?.ok && !visible.length && (
        <p role="status">No instances match the current filter.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Instance and loot data from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
      </p>
    </section>
  );
}
