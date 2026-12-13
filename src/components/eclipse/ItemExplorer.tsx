/**
 * Item Explorer — search ForeverDB items and inspect details.
 * Uses ForeverDB API; falls back gracefully when unconfigured.
 */
import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Heart, HeartOff, Loader2, Search, SlidersHorizontal, X } from "lucide-react";

import { useCatalogItem } from "@/components/intelligence/use-catalog-item";
import { CatalogPagination } from "@/components/intelligence/CatalogPagination";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { fdbSearchItemsFn } from "@/lib/foreverdb.functions";
import type { FdbItem, FdbItemSearchResult } from "@/lib/foreverdb.functions";
import type { FdbItemFilters, FdbVisibleItem } from "@/lib/intelligence/providers/foreverdb-api";
import { addToWishlist, isInWishlist, removeFromWishlist } from "@/lib/eclipse-wishlist";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function qualityStyle(qualityId: number): string {
  switch (qualityId) {
    case 1:
      return "text-muted-foreground";
    case 2:
      return "text-green-500";
    case 3:
      return "text-blue-400";
    case 4:
      return "text-purple-400";
    case 5:
      return "text-yellow-400";
    default:
      return "text-foreground";
  }
}

function WishButton({ item }: { item: FdbVisibleItem }) {
  const [wished, setWished] = useState(() => isInWishlist(item.id));

  function toggle() {
    if (wished) {
      removeFromWishlist(item.id);
      setWished(false);
    } else {
      addToWishlist({
        itemId: item.id,
        itemName: item.name,
        itemLevel: item.itemLevel,
        quality: item.quality,
        qualityId: item.qualityId,
        slot: item.inventoryType ?? null,
        iconUrl: item.icon ?? null,
        url: item.url,
      });
      setWished(true);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "flex items-center gap-1 text-xs px-2 py-1 rounded-lg border transition-colors",
        wished
          ? "border-red-400/50 bg-red-400/10 text-red-400"
          : "border-border/50 text-muted-foreground hover:border-red-400/30 hover:text-red-400",
      )}
      aria-label={wished ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
    >
      {wished ? <HeartOff className="size-3" /> : <Heart className="size-3" />}
      {wished ? "Wishlisted" : "Wishlist"}
    </button>
  );
}

function ItemDetailPanel({ item }: { item: FdbItem }) {
  if (item.hidden) {
    return (
      <div className="space-y-3">
        <h2 className="font-display text-xl">{item.name}</h2>
        <p>{item.note || "This item’s stats are hidden in the Forever client."}</p>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-primary underline"
        >
          View on ForeverDB
        </a>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border/50 bg-background/80 p-4 space-y-3">
      <div className="flex items-start gap-3">
        {item.icon && (
          <img
            src={item.icon}
            alt=""
            width={48}
            height={48}
            className="rounded-md border border-border/40 shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "font-display text-lg font-semibold leading-tight",
              qualityStyle(item.qualityId),
            )}
          >
            {item.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {[item.quality, item.inventoryType, item.subclass].filter(Boolean).join(" · ")}
          </p>
          {item.itemLevel != null && (
            <p className="text-xs text-muted-foreground">
              Item Level {item.itemLevel}
              {item.requiredLevel ? ` · Requires Level ${item.requiredLevel}` : ""}
            </p>
          )}
        </div>
      </div>

      {item.armor != null && item.armor > 0 && (
        <p className="text-sm text-foreground">{item.armor} Armor</p>
      )}

      {item.damage && (
        <p className="text-sm text-foreground">
          {item.damage.min}–{item.damage.max} {item.damage.school} Damage · Speed {item.speed}
        </p>
      )}

      {Array.isArray(item.stats) && item.stats.length > 0 && (
        <ul className="space-y-0.5 text-sm">
          {item.stats.map((s) => (
            <li key={s.statId ?? `${s.stat}-${s.value}`} className="text-green-400">
              +{s.value} {s.stat}
            </li>
          ))}
        </ul>
      )}

      {Array.isArray(item.effects) && item.effects.length > 0 && (
        <ul className="space-y-1">
          {item.effects.map((e) => {
            const text = e.text ?? "";
            return (
              <li
                key={e.spellId ?? text.slice(0, 24)}
                className="text-xs text-yellow-300/90 italic"
              >
                <span className="text-muted-foreground capitalize">{e.trigger ?? "effect"}:</span>{" "}
                {text}
              </li>
            );
          })}
        </ul>
      )}

      {item.bonding && <p className="text-xs text-muted-foreground">{item.bonding}</p>}

      {item.unique && <p className="text-xs text-muted-foreground">Unique</p>}
      {item.rewardFrom && item.rewardFrom.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold">Quest rewards</h3>
          <ul className="mt-1 grid gap-1 text-sm">
            {item.rewardFrom.map((reward) => (
              <li key={reward.questId}>
                <a
                  className="text-primary underline-offset-2 hover:underline"
                  href={reward.url ?? `https://foreverdb.net/quest/${reward.questId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {reward.name}
                </a>
                {reward.source && (
                  <small className="ml-2 text-muted-foreground">{reward.source}</small>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.betaEvent && <p className="text-xs text-yellow-500/80">⚠ Beta event item</p>}

      {item.speculation && (
        <p className="text-xs text-yellow-500/80">⚠ Speculation — not confirmed in Forever</p>
      )}

      <div className="flex flex-wrap gap-3 pt-1 items-center">
        <WishButton item={item} />
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          <ExternalLink className="size-3" />
          ForeverDB
        </a>
        <a
          href={`https://www.wowhead.com/forever/item=${item.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          <ExternalLink className="size-3" />
          Wowhead Forever
        </a>
      </div>
    </div>
  );
}

function SearchResultRow({
  item,
  selected,
  onSelect,
}: {
  item: FdbItemSearchResult;
  selected: boolean;
  onSelect: (trigger: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) => onSelect(event.currentTarget)}
      className={cn(
        "w-full flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
        selected
          ? "border-primary/50 bg-primary/8"
          : "border-border/40 hover:border-border hover:bg-muted/30",
      )}
    >
      {item.icon ? (
        <img src={item.icon} alt="" width={28} height={28} className="rounded shrink-0" />
      ) : (
        <span className="size-7 rounded bg-muted shrink-0" />
      )}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-sm font-medium", qualityStyle(item.qualityId))}>
          {item.name}
        </span>
        <span className="block text-[11px] text-muted-foreground">
          {item.inventoryType} · ilvl {item.itemLevel}
          {item.requiredLevel ? ` · req ${item.requiredLevel}` : ""}
        </span>
      </span>
    </button>
  );
}

interface ItemExplorerProps {
  initialQuery?: string;
  compact?: boolean;
}

function exactItemId(query: string) {
  const value = Number(query);
  return /^\d+$/.test(query) && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function ItemExplorer({ initialQuery = "", compact = false }: ItemExplorerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [committed, setCommitted] = useState(initialQuery);
  const [filters, setFilters] = useState<FdbItemFilters>({});
  const [applied, setApplied] = useState<FdbItemFilters>({});
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(() => exactItemId(initialQuery));
  const inputRef = useRef<HTMLInputElement>(null);
  const lastTrigger = useRef<HTMLButtonElement>(null);

  const searchFn = useServerFn(fdbSearchItemsFn);

  const searchQuery = useQuery({
    queryKey: ["fdb-item-search", committed, offset, applied],
    queryFn: () => searchFn({ data: { query: committed, limit: 20, offset, ...applied } }),
    enabled: committed.trim().length >= 2 && exactItemId(committed) == null,
    staleTime: 60_000,
  });

  const detailQuery = useCatalogItem(selectedId);

  function handleSearch() {
    const q = query.trim();
    const itemId = exactItemId(q);
    if (itemId) {
      lastTrigger.current = null;
      setOffset(0);
      setCommitted(q);
      setSelectedId(itemId);
      return;
    }
    if (q.length < 2) return;
    if (
      q !== committed ||
      filters.quality !== applied.quality ||
      filters.maxLevel !== applied.maxLevel
    ) {
      setSelectedId(null);
      setOffset(0);
    }
    setCommitted(q);
    setApplied(filters);
  }

  const searchData = searchQuery.data;
  const detailData = detailQuery.data;
  const results = searchData?.ok ? searchData.items : [];
  const detail = detailData?.ok ? detailData.item : null;

  return (
    <div className={cn("space-y-3", compact && "space-y-2")}>
      <form
        className="flex gap-2"
        role="search"
        aria-label="Find catalog items"
        onSubmit={(event) => {
          event.preventDefault();
          handleSearch();
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            maxLength={100}
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Item name or ID…"
            className="pl-9 pr-9"
            aria-label="Search items"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCommitted("");
                setOffset(0);
                setSelectedId(null);
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={query.trim().length < 2 && exactItemId(query.trim()) == null}
          className="intel-chip is-primary shrink-0"
        >
          Search
        </button>
      </form>
      <details className="catalog-filters">
        <summary>
          <SlidersHorizontal size={15} aria-hidden /> Filters
          {(applied.quality != null || applied.maxLevel != null) && (
            <span className="text-primary">Active</span>
          )}
        </summary>
        <div className="catalog-toolbar">
          <label className="catalog-field">
            <span>Quality</span>
            <select
              value={filters.quality ?? ""}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  quality: event.target.value === "" ? undefined : Number(event.target.value),
                })
              }
            >
              <option value="">Any quality</option>
              {["Poor", "Common", "Uncommon", "Rare", "Epic", "Legendary"].map((quality, index) => (
                <option key={quality} value={index}>
                  {quality}
                </option>
              ))}
            </select>
          </label>
          <label className="catalog-field">
            <span>Maximum required level</span>
            <select
              value={filters.maxLevel ?? ""}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  maxLevel: event.target.value === "" ? undefined : Number(event.target.value),
                })
              }
            >
              <option value="">Any level</option>
              {Array.from({ length: 60 }, (_, index) => index + 1).map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="intel-chip"
            disabled={query.trim().length < 2 || exactItemId(query.trim()) != null}
            onClick={handleSearch}
          >
            Apply filters
          </button>
        </div>
      </details>

      {!committed.trim() && (
        <div className="intel-search-guide">
          <strong>Find an item in ForeverDB</strong>
          <p>Enter a name, item ID, or ForeverDB item link. Use filters to narrow a name search.</p>
        </div>
      )}

      {searchQuery.isLoading && (
        <p className="intel-muted flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Searching ForeverDB…
        </p>
      )}

      {searchQuery.isError && (
        <p role="alert">
          Could not complete the search.{" "}
          <button className="underline" type="button" onClick={() => void searchQuery.refetch()}>
            Retry
          </button>
        </p>
      )}
      {searchData && !searchData.ok && (
        <p className="intel-muted text-destructive">{searchData.reason}</p>
      )}

      {results.length > 0 && (
        <div className="space-y-1">
          {results.map((item) => (
            <SearchResultRow
              key={item.id}
              item={item}
              selected={item.id === selectedId}
              onSelect={(trigger) => {
                lastTrigger.current = trigger;
                setSelectedId(item.id);
              }}
            />
          ))}
        </div>
      )}

      {searchData?.ok && results.length === 0 && (
        <p className="intel-muted">No items found for "{committed}".</p>
      )}
      {searchData?.ok && (
        <CatalogPagination
          page={searchData.page}
          count={results.length}
          pageSize={20}
          onChange={(next) => {
            setSelectedId(null);
            setOffset(next);
          }}
        />
      )}

      <Dialog
        open={selectedId != null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent
          variant="sheet"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const trigger = lastTrigger.current;
            (trigger?.isConnected ? trigger : inputRef.current)?.focus();
          }}
        >
          <DialogTitle className="sr-only">{detail?.name ?? "Item details"}</DialogTitle>
          <DialogDescription className="sr-only">ForeverDB item details</DialogDescription>
          {detailQuery.isLoading && (
            <p className="intel-muted flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Loading item…
            </p>
          )}
          {detail && <ItemDetailPanel item={detail} />}
          {(detailQuery.isError || (detailData && !detailData.ok)) && (
            <p className="intel-muted text-destructive">
              {detailData?.ok === false ? detailData.reason : "Could not load item details."}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {!compact && (
        <p className="text-[11px] text-muted-foreground">
          <a
            href="https://foreverdb.net"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            ForeverDB.net
          </a>{" "}
          · Forever game data · Not affiliated with Blizzard.
        </p>
      )}
    </div>
  );
}
