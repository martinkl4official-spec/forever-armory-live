/**
 * Item Explorer — search ForeverDB items and inspect details.
 * Uses ForeverDB API; falls back gracefully when unconfigured.
 */
import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Heart, HeartOff, Loader2, Search, X } from "lucide-react";

import { fdbLookupItem, fdbSearchItemsFn } from "@/lib/foreverdb.functions";
import type { FdbItem, FdbItemSearchResult } from "@/lib/foreverdb.functions";
import {
  addToWishlist,
  isInWishlist,
  removeFromWishlist,
} from "@/lib/eclipse-wishlist";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function qualityStyle(qualityId: number): string {
  switch (qualityId) {
    case 1: return "text-muted-foreground";
    case 2: return "text-green-500";
    case 3: return "text-blue-400";
    case 4: return "text-purple-400";
    case 5: return "text-yellow-400";
    default: return "text-foreground";
  }
}

function WishButton({ item }: { item: FdbItem }) {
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
          <p className={cn("font-display text-lg font-semibold leading-tight", qualityStyle(item.qualityId))}>
            {item.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {item.quality} · {item.inventoryType} · {item.subclass}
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
              <li key={e.spellId ?? text.slice(0, 24)} className="text-xs text-yellow-300/90 italic">
                <span className="text-muted-foreground capitalize">{e.trigger ?? "effect"}:</span>{" "}
                {text.slice(0, 200)}
                {text.length > 200 ? "…" : ""}
              </li>
            );
          })}
        </ul>
      )}

      {item.bonding && (
        <p className="text-xs text-muted-foreground">{item.bonding}</p>
      )}

      {item.unique && (
        <p className="text-xs text-muted-foreground">Unique</p>
      )}

      {item.betaEvent && (
        <p className="text-xs text-yellow-500/80">⚠ Beta event item</p>
      )}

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
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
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

export function ItemExplorer({ initialQuery = "", compact = false }: ItemExplorerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [committed, setCommitted] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const searchFn = useServerFn(fdbSearchItemsFn);
  const lookupFn = useServerFn(fdbLookupItem);

  const searchQuery = useQuery({
    queryKey: ["fdb-item-search", committed],
    queryFn: () => searchFn({ data: { query: committed, limit: 20 } }),
    enabled: committed.trim().length >= 2,
    staleTime: 1000 * 60 * 5,
  });

  const detailQuery = useQuery({
    queryKey: ["fdb-item-detail", selectedId],
    queryFn: () => lookupFn({ data: { itemId: selectedId! } }),
    enabled: selectedId != null,
    staleTime: 1000 * 60 * 10,
  });

  function handleSearch() {
    const q = query.trim();
    if (q.length >= 2) setCommitted(q);
  }

  type SearchResult = { ok: true; items: FdbItemSearchResult[]; build: string } | { ok: false; reason: string; items: FdbItemSearchResult[] };
  type DetailResult = { ok: true; item: FdbItem; build: string } | { ok: false; reason: string };
  const searchData = searchQuery.data as SearchResult | undefined;
  const detailData = detailQuery.data as DetailResult | undefined;
  const results = searchData?.ok ? searchData.items : [];
  const detail = detailData?.ok ? detailData.item : null;

  return (
    <div className={cn("space-y-3", compact && "space-y-2")}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            placeholder="Search Forever items…"
            className="pl-9 pr-9"
            aria-label="Search items"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setCommitted(""); setSelectedId(null); inputRef.current?.focus(); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={query.trim().length < 2}
          className="intel-chip is-primary shrink-0"
        >
          Search
        </button>
      </div>

      {searchQuery.isLoading && (
        <p className="intel-muted flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Searching ForeverDB…
        </p>
      )}

      {searchData && !searchData.ok && (
        <p className="intel-muted text-destructive">{searchData.reason}</p>
      )}

      {results.length > 0 && (
        <div className={cn("space-y-1", compact ? "max-h-52 overflow-y-auto" : "max-h-72 overflow-y-auto")}>
          {results.map((item) => (
            <SearchResultRow
              key={item.id}
              item={item}
              selected={item.id === selectedId}
              onSelect={() => setSelectedId(item.id === selectedId ? null : item.id)}
            />
          ))}
        </div>
      )}

      {results.length === 0 && committed.length >= 2 && !searchQuery.isLoading && (
        <p className="intel-muted">No items found for "{committed}".</p>
      )}

      {selectedId != null && (
        <div>
          {detailQuery.isLoading && (
            <p className="intel-muted flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Loading item…
            </p>
          )}
          {detail && <ItemDetailPanel item={detail} />}
          {detailData && !detailData.ok && (
            <p className="intel-muted text-destructive">{detailData.reason}</p>
          )}
        </div>
      )}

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
