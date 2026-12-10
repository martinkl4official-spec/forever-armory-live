import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { fdbGetBisFn, fdbListBisSpecsFn } from "@/lib/foreverdb.functions";
import {
  classToBisPrefix,
  foreverDbSlotLabel,
  heroToBisSpecId,
} from "@/lib/intelligence/foreverdb-slots";
import type { FdbBisItem, FdbBisSlot } from "@/lib/intelligence/providers/foreverdb-api";

const itemLink = (item: FdbBisItem) => item.url || `https://foreverdb.net/item/${item.itemId}`;

function RankingRow({ slot }: { slot: FdbBisSlot }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        className="catalog-list-action"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <small>{foreverDbSlotLabel(slot.slot)}</small>
          <strong>{slot.best.name}</strong>
          <small>
            {[
              slot.best.itemLevel && `Item level ${slot.best.itemLevel}`,
              slot.best.seenInForever && "Seen in Forever",
              slot.best.ease,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {open && (
        <div className="catalog-dungeon-detail">
          <a
            className="catalog-inline-action"
            href={itemLink(slot.best)}
            target="_blank"
            rel="noreferrer"
          >
            View {slot.best.name} on ForeverDB <ArrowUpRight size={14} aria-hidden />
          </a>
          {!!slot.alternatives?.length && (
            <section>
              <h3 className="text-sm font-semibold">Alternatives</h3>
              <ul className="catalog-list">
                {slot.alternatives.map((item) => (
                  <li key={item.itemId}>
                    <a
                      className="catalog-list-action"
                      href={itemLink(item)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>
                        <strong>{item.name}</strong>
                        <small>
                          {[
                            item.itemLevel && `Item level ${item.itemLevel}`,
                            item.percentBelowBest != null &&
                              `${item.percentBelowBest}% below top pick`,
                            item.ease,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </span>
                      <ArrowUpRight size={14} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!!slot.enhancements?.length && (
            <section>
              <h3 className="text-sm font-semibold">Enhancements</h3>
              <ol className="mt-1 grid gap-2 text-sm">
                {slot.enhancements.map((enhancement) => (
                  <li key={enhancement.id}>
                    <strong>
                      #{enhancement.rank} {enhancement.name}
                    </strong>
                    {enhancement.effect && <p>{enhancement.effect}</p>}
                    {enhancement.profession && (
                      <p className="catalog-note">
                        {enhancement.profession}
                        {enhancement.skill ? ` · Skill ${enhancement.skill}` : ""}
                      </p>
                    )}
                    {!!enhancement.hardToGet?.length && (
                      <p className="catalog-note">{enhancement.hardToGet.join(" · ")}</p>
                    )}
                    {!!enhancement.materials?.length && (
                      <p className="catalog-note">
                        {enhancement.materials
                          .map((material) => `${material.count} × ${material.name}`)
                          .join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </li>
  );
}

function Rankings({
  specId,
  mode,
  level,
  easy,
}: {
  specId: string;
  mode: "pve" | "pvp";
  level: number;
  easy: boolean;
}) {
  const load = useServerFn(fdbGetBisFn);
  const query = useQuery({
    queryKey: ["fdb-bis-ranking", specId, mode, level, easy],
    queryFn: () => load({ data: { specId, mode, level, easy } }),
    staleTime: 60_000,
  });
  if (query.isPending) return <p role="status">Loading ForeverDB rankings…</p>;
  if (!query.data?.ok)
    return (
      <p role="alert">
        {query.data?.reason ?? "Could not load rankings."}{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );
  const slots = query.data.bis.slots.filter((slot) => slot?.best?.itemId && slot.best.name);
  return (
    <>
      {slots.length > 0 ? (
        <ul className="catalog-list">
          {slots.map((slot) => (
            <RankingRow key={slot.slot} slot={slot} />
          ))}
        </ul>
      ) : (
        <p role="status">No ranked items were returned for these filters.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Rankings and acquisition data from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
      </p>
    </>
  );
}

export function BiSPanel({
  className,
  spec,
  level,
}: {
  className: string;
  spec: string | null | undefined;
  level?: number | null;
}) {
  const [picked, setPicked] = useState<string>();
  const [mode, setMode] = useState<"pve" | "pvp">("pve");
  const [levelOverride, setLevelOverride] = useState<number>();
  const [easy, setEasy] = useState(false);
  const load = useServerFn(fdbListBisSpecsFn);
  const query = useQuery({ queryKey: ["fdb-bis-specs"], queryFn: () => load(), staleTime: 60_000 });
  if (query.isPending) return <p role="status">Loading ForeverDB specializations…</p>;
  if (!query.data?.ok)
    return (
      <p role="alert">
        {query.data?.reason ?? "Specializations could not load."}{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );
  const specs = query.data.specs;
  const groups = [...new Set(specs.map((entry) => entry.class))];
  const classKey = classToBisPrefix(className);
  groups.sort(
    (a, b) => Number(classToBisPrefix(b) === classKey) - Number(classToBisPrefix(a) === classKey),
  );
  const suggested = heroToBisSpecId(className, spec);
  const specId = picked ?? specs.find((entry) => entry.id === suggested)?.id ?? "";
  const rankingLevel = levelOverride ?? (level != null && level >= 1 && level <= 60 ? level : 60);

  return (
    <section className="space-y-3" aria-label="Best in slot rankings">
      <div className="catalog-toolbar">
        <label className="catalog-field">
          <span>Specialization</span>
          <select
            aria-label="Specialization"
            value={specId}
            onChange={(event) => setPicked(event.target.value)}
          >
            <option value="">Choose specialization</option>
            {groups.map((name) => (
              <optgroup key={name} label={name}>
                {specs
                  .filter((entry) => entry.class === name)
                  .map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.class} · {entry.spec}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="catalog-field">
          <span>Mode</span>
          <select
            aria-label="Mode"
            value={mode}
            onChange={(event) => setMode(event.target.value as "pve" | "pvp")}
          >
            <option value="pve">PvE</option>
            <option value="pvp">PvP</option>
          </select>
        </label>
        <label className="catalog-field">
          <span>Level</span>
          <select
            aria-label="Level"
            value={rankingLevel}
            onChange={(event) => setLevelOverride(Number(event.target.value))}
          >
            {Array.from({ length: 60 }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="catalog-check">
          <input
            type="checkbox"
            checked={easy}
            onChange={(event) => setEasy(event.target.checked)}
          />{" "}
          Easier to obtain
        </label>
      </div>
      {specId ? (
        <Rankings
          key={`${specId}-${mode}-${rankingLevel}-${easy}`}
          specId={specId}
          mode={mode}
          level={rankingLevel}
          easy={easy}
        />
      ) : (
        <p className="catalog-note">Choose a specialization to see ForeverDB rankings.</p>
      )}
    </section>
  );
}
