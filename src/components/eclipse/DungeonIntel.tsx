import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  fdbGetDungeonFn,
  fdbGetDungeonPicksFn,
  fdbListBisSpecsFn,
  fdbListDungeonsFn,
} from "@/lib/foreverdb.functions";
import { bestDungeonPicks } from "@/lib/intelligence/dungeon-picks";
import { classToBisPrefix, heroToBisSpecId } from "@/lib/intelligence/foreverdb-slots";
import type { FdbDungeonDrop, FdbDungeonStub } from "@/lib/intelligence/providers/foreverdb-api";
import { SLOT_LABELS, type Character, type EquippedItem } from "@/lib/wow-types";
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

function InstanceCatalog() {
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
    </section>
  );
}

interface DungeonHero {
  name: string;
  className: string | null;
  spec: string | null;
  level: number | null;
  faction: Character["faction"] | null;
  equipped: EquippedItem[] | null;
  equipmentPending: boolean;
}

function HeroDungeonPicks({ hero }: { hero: DungeonHero }) {
  const loadSpecs = useServerFn(fdbListBisSpecsFn);
  const loadPicks = useServerFn(fdbGetDungeonPicksFn);
  const [pickedSpec, setPickedSpec] = useState("");
  const specs = useQuery({
    queryKey: ["fdb-bis-specs"],
    queryFn: () => loadSpecs(),
    staleTime: 60_000,
  });
  const classSpecs = (specs.data?.ok ? specs.data.specs : []).filter(
    (entry) => classToBisPrefix(entry.class) === classToBisPrefix(hero.className ?? ""),
  );
  const heroSpec = heroToBisSpecId(hero.className ?? "", hero.spec);
  const spec = classSpecs.find((entry) => entry.id === (pickedSpec || heroSpec)) ?? classSpecs[0];
  const side = hero.faction === "ALLIANCE" ? "a" : hero.faction === "HORDE" ? "h" : undefined;
  const level = hero.level;
  const eligible = Boolean(spec && level && level >= 1 && level <= 60);
  const picks = useQuery({
    queryKey: ["fdb-dungeon-picks", spec?.id, level, side],
    queryFn: () => loadPicks({ data: { specId: spec!.id, level: level!, side } }),
    enabled: eligible && !hero.equipmentPending,
    staleTime: 60_000,
    retry: false,
  });
  const entries =
    picks.data?.ok && level
      ? bestDungeonPicks(picks.data.slots, picks.data.sources, hero.equipped, level)
      : [];
  return (
    <section className="space-y-3" aria-label="Best drops for your hero">
      {specs.isPending && (
        <p className="catalog-note" role="status">
          Loading specializations…
        </p>
      )}
      {(specs.isError || specs.data?.ok === false) && (
        <p className="catalog-note" role="alert">
          {specs.data?.ok === false ? specs.data.reason : "Could not load specializations."}{" "}
          <button type="button" className="underline" onClick={() => void specs.refetch()}>
            Retry
          </button>
        </p>
      )}
      {specs.data?.ok && !spec && (
        <p className="catalog-note">No ForeverDB rankings are available for this hero’s class.</p>
      )}
      {spec && (
        <div className="catalog-toolbar">
          <span className="catalog-note">
            {hero.name}
            {level ? ` · Level ${level}` : ""}
          </span>
          <label>
            <span className="sr-only">Loot specialization</span>
            <select value={spec.id} onChange={(event) => setPickedSpec(event.target.value)}>
              {classSpecs.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.spec}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {spec && !eligible && (
        <p className="catalog-note">
          Refresh this hero’s level in Heroes to find drops they can equip.
        </p>
      )}
      {eligible && picks.isPending && (
        <p className="catalog-note" role="status">
          {hero.equipmentPending
            ? "Loading the hero’s equipment…"
            : "Checking ranked drops and their sources…"}
        </p>
      )}
      {eligible && (picks.isError || picks.data?.ok === false) && (
        <p className="catalog-note" role="alert">
          {picks.data?.ok === false ? picks.data.reason : "Could not check dungeon drops."}{" "}
          <button type="button" className="underline" onClick={() => void picks.refetch()}>
            Retry
          </button>
        </p>
      )}
      {picks.data?.ok && picks.data.truncated && (
        <p className="catalog-note" role="status">
          Dungeon checks stopped at the time limit. Results below cover the instances checked so far.
        </p>
      )}
      {picks.data?.ok && picks.data.unavailable > 0 && (
        <p className="catalog-note" role="status">
          {picks.data.unavailable} instance loot tables could not be checked.{" "}
          <button type="button" className="underline" onClick={() => void picks.refetch()}>
            Retry
          </button>
        </p>
      )}
      {picks.data?.ok && picks.data.checked > 0 && entries.length === 0 && (
        <p className="catalog-note" role="status">
          No ranked, confirmed drops matched this hero’s level and equipment in the instances
          checked.
        </p>
      )}
      {picks.data?.ok && picks.data.checked === 0 && picks.data.unavailable === 0 && (
        <p className="catalog-note" role="status">
          No listed instances match this hero’s level yet.
        </p>
      )}
      {entries.length > 0 && (
        <>
          <p className="catalog-note">
            Best confirmed drop per slot from ForeverDB’s PvE rankings.
          </p>
          <ul className="catalog-list catalog-hero-picks">
            {entries.map(({ slot, item, sources, status }) => (
              <li key={slot}>
                <a
                  className="catalog-list-action"
                  href={itemUrl(item.itemId)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {sources[0]?.icon && (
                    <img
                      src={sources[0].icon}
                      width={32}
                      height={32}
                      alt=""
                      loading="lazy"
                      className="size-8 rounded"
                    />
                  )}
                  <span>
                    <strong>{item.name}</strong>
                    <small className="catalog-pick-rank">
                      <span>{SLOT_LABELS[slot]}</span>
                      <span>{status}</span>
                    </small>
                    {sources.map((source) => (
                      <small
                        className="catalog-pick-source"
                        key={`${source.instance}-${source.boss}`}
                      >
                        <b>{source.instance}</b> · {source.boss}
                        {source.chance != null && ` · ${source.chance}% observed drop rate`}
                      </small>
                    ))}
                  </span>
                  <ArrowUpRight size={15} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function DungeonIntel({ hero }: { hero: DungeonHero | null }) {
  const [browse, setBrowse] = useState(false);
  return (
    <div className="space-y-3">
      {hero && (
        <div
          className="catalog-toolbar catalog-loot-tabs"
          role="group"
          aria-label="Dungeon loot view"
        >
          <button
            type="button"
            className="catalog-inline-action"
            aria-pressed={!browse}
            onClick={() => setBrowse(false)}
          >
            Best for my hero
          </button>
          <button
            type="button"
            className="catalog-inline-action"
            aria-pressed={browse}
            onClick={() => setBrowse(true)}
          >
            Browse all loot
          </button>
        </div>
      )}
      {!hero || browse ? (
        <InstanceCatalog />
      ) : (
        <HeroDungeonPicks key={hero.name + hero.className} hero={hero} />
      )}
      <p className="text-xs text-muted-foreground">
        Rankings and loot data from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
      </p>
    </div>
  );
}
