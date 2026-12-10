import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { CatalogPagination } from "@/components/intelligence/CatalogPagination";
import { useCatalogItem } from "@/components/intelligence/use-catalog-item";
import { fdbGetItemSetFn, fdbSearchItemSetsFn } from "@/lib/foreverdb.functions";
import { Input } from "@/components/ui/input";
import type { EquippedItem } from "@/lib/wow-types";

const PAGE_SIZE = 20;
const PIECE_PAGE_SIZE = 8;

function SetPiece({ id, equipped }: { id: number; equipped?: EquippedItem | undefined }) {
  const item = useCatalogItem(equipped ? null : id);
  const result = item.data?.ok ? item.data.item : undefined;
  const name = equipped?.name ?? result?.name ?? `Item #${id}`;
  const catalogued = result?.hidden ? undefined : result;
  const icon = equipped?.iconUrl ?? catalogued?.icon;
  return (
    <li>
      <a
        className="catalog-list-action"
        href={result?.url ?? `https://foreverdb.net/item/${id}`}
        target="_blank"
        rel="noreferrer"
      >
        {icon && (
          <img
            src={icon}
            width={30}
            height={30}
            alt=""
            className="size-[30px] rounded"
            loading="lazy"
          />
        )}
        <span>
          <strong>{name}</strong>
          <small>{equipped ? "Equipped" : catalogued?.inventoryType}</small>
        </span>
        {equipped ? <Check size={16} aria-hidden /> : <ArrowUpRight size={16} aria-hidden />}
      </a>
    </li>
  );
}

function SetDetails({ setId, equipped }: { setId: number; equipped: EquippedItem[] }) {
  const load = useServerFn(fdbGetItemSetFn);
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: ["fdb-itemset", setId],
    queryFn: () => load({ data: { setId } }),
    staleTime: 60_000,
  });
  if (query.isPending)
    return (
      <p className="catalog-note" role="status">
        Loading set pieces…
      </p>
    );
  if (!query.data?.ok)
    return (
      <p className="catalog-note" role="alert">
        {query.data?.reason ?? "Could not load set details."}{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );

  const { set } = query.data;
  const equippedById = new Map(equipped.map((item) => [item.id, item]));
  const pieces = set.items.slice(offset, offset + PIECE_PAGE_SIZE);
  const matched = set.items.filter((id) => equippedById.has(id)).length;
  return (
    <div className="catalog-dungeon-detail">
      {equipped.length > 0 && (
        <p className="catalog-note">
          {matched} of {set.items.length} equipped
        </p>
      )}
      {set.betaEvent && <p className="catalog-note">Historical beta event set.</p>}
      {set.speculation && (
        <p className="catalog-note">
          {set.speculationReasons?.join(" · ") ||
            "Availability has yet to be confirmed in Forever."}
        </p>
      )}
      {!!set.bonuses.length && (
        <section>
          <h3 className="text-sm font-semibold">Set bonuses</h3>
          <ul className="mt-1 grid gap-2 text-sm">
            {set.bonuses.map((bonus) => (
              <li key={`${bonus.pieces}-${bonus.spellId}`}>
                <strong
                  className={
                    equipped.length && matched >= bonus.pieces
                      ? "text-primary"
                      : "text-muted-foreground"
                  }
                >
                  {bonus.pieces} pieces
                </strong>{" "}
                · {bonus.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ul className="catalog-list" aria-label="Set pieces">
        {pieces.map((id) => (
          <SetPiece key={id} id={id} equipped={equippedById.get(id)} />
        ))}
      </ul>
      <CatalogPagination
        page={{
          offset,
          total: set.items.length,
          nextOffset: offset + PIECE_PAGE_SIZE < set.items.length ? offset + PIECE_PAGE_SIZE : null,
        }}
        count={pieces.length}
        pageSize={PIECE_PAGE_SIZE}
        onChange={setOffset}
      />
      <a className="catalog-inline-action" href={set.url} target="_blank" rel="noreferrer">
        View set on ForeverDB <ArrowUpRight size={15} aria-hidden />
      </a>
    </div>
  );
}

export function ItemSetsPanel({ equipped = [] }: { equipped?: EquippedItem[] }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const load = useServerFn(fdbSearchItemSetsFn);
  const result = useQuery({
    queryKey: ["fdb-itemsets-search", search, offset],
    queryFn: () => load({ data: { query: search, offset } }),
    enabled: search.length >= 2,
    staleTime: 60_000,
  });
  const data = result.data?.ok ? result.data : undefined;
  return (
    <section className="space-y-3" aria-label="Item set catalogue">
      <form
        className="flex items-center gap-2"
        role="search"
        aria-label="Find item sets"
        onSubmit={(event) => {
          event.preventDefault();
          const value = query.trim();
          if (value.length >= 2) {
            setSearch(value);
            setOffset(0);
            setSelected(null);
          }
        }}
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search item sets…"
          aria-label="Search item sets"
          maxLength={100}
        />
        <button type="submit" className="intel-chip is-primary" disabled={query.trim().length < 2}>
          Search
        </button>
      </form>
      {result.isLoading && <p role="status">Searching item sets…</p>}
      {result.data?.ok === false && <p role="alert">{result.data.reason}</p>}
      {result.isError && (
        <p role="alert">
          Could not complete the search.{" "}
          <button className="underline" type="button" onClick={() => void result.refetch()}>
            Retry
          </button>
        </p>
      )}
      {data && !data.sets.length && <p role="status">No item sets match “{search}”.</p>}
      {data && (
        <ul className="catalog-list">
          {data.sets.map((set) => {
            const open = selected === set.id;
            return (
              <li key={set.id}>
                <button
                  className="catalog-list-action"
                  type="button"
                  aria-expanded={open}
                  onClick={() => setSelected(open ? null : set.id)}
                >
                  <span>
                    <strong>{set.name}</strong>
                  </span>
                  <ChevronDown size={16} aria-hidden />
                </button>
                {open && <SetDetails setId={set.id} equipped={equipped} />}
              </li>
            );
          })}
        </ul>
      )}
      {data && (
        <CatalogPagination
          page={data.page}
          count={data.sets.length}
          pageSize={PAGE_SIZE}
          onChange={(next) => {
            setOffset(next);
            setSelected(null);
          }}
        />
      )}
      <p className="text-xs text-muted-foreground">
        Item set data from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
      </p>
    </section>
  );
}
