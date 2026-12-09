/**
 * Item Sets Panel — search ForeverDB item sets + show pieces.
 * Tracks which pieces are equipped by the hero.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ExternalLink, Layers, Loader2, Search } from "lucide-react";

import { fdbGetItemSetFn, fdbSearchItemSetsFn } from "@/lib/foreverdb.functions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { EquippedItem } from "@/lib/wow-types";

interface ItemSetsPanelProps {
  equipped?: EquippedItem[];
}

export function ItemSetsPanel({ equipped = [] }: ItemSetsPanelProps) {
  const [query, setQuery] = useState("");
  const [committed, setCommitted] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const searchFn = useServerFn(fdbSearchItemSetsFn);
  const getFn = useServerFn(fdbGetItemSetFn);

  // Build set of equipped item IDs for piece tracking
  const equippedIds = new Set(equipped.map((e) => e.id));

  const searchQuery = useQuery({
    queryKey: ["fdb-itemsets-search", committed],
    queryFn: () => searchFn({ data: { query: committed } }),
    enabled: committed.trim().length >= 2,
    staleTime: 1000 * 60 * 10,
  });

  const detailQuery = useQuery({
    queryKey: ["fdb-itemset-detail", selectedId],
    queryFn: () => getFn({ data: { setId: selectedId! } }),
    enabled: selectedId != null,
    staleTime: 1000 * 60 * 15,
  });

  function handleSearch() {
    const q = query.trim();
    if (q.length >= 2) setCommitted(q);
  }

  type SearchData = { ok: true; sets: Array<{ id: number; name: string; url: string }>; build: string } | { ok: false; reason: string; sets: Array<{ id: number; name: string; url: string }> };
  const searchData = searchQuery.data as SearchData | undefined;
  const sets = searchData?.ok ? searchData.sets : [];

  type DetailData = { ok: true; set: { id: number; name: string; url: string; pieces: Array<{ itemId: number; name: string; slot: string; url: string }>; bonuses: Array<{ pieces: number; description: string }> }; build: string } | { ok: false; reason: string };
  const detailData = detailQuery.data as DetailData | undefined;
  const detail = detailData?.ok ? detailData.set : null;

  const equippedPieceCount = detail
    ? detail.pieces.filter((p) => equippedIds.has(p.itemId)).length
    : 0;

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-center gap-2">
        <Layers className="size-4 text-gold shrink-0" aria-hidden />
        <div>
          <p className="intel-kicker">Item Sets</p>
          <h2 className="intel-title text-base">Forever set bonuses</h2>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            placeholder="Search item sets…"
            className="pl-9"
            aria-label="Search item sets"
          />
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
          <Loader2 className="size-4 animate-spin" /> Searching item sets…
        </p>
      )}

      {searchData && !searchData.ok && (
        <p className="intel-muted text-destructive">{searchData.reason}</p>
      )}

      {sets.length > 0 && (
        <ul className="space-y-1 max-h-48 overflow-y-auto">
          {sets.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
                className={cn(
                  "w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors",
                  s.id === selectedId
                    ? "border-primary/50 bg-primary/8"
                    : "border-border/40 hover:border-border",
                )}
              >
                <Layers className="size-3.5 text-muted-foreground shrink-0" />
                <span className="flex-1 truncate text-sm font-medium text-foreground">{s.name}</span>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-primary hover:text-primary/80"
                  aria-label={`View ${s.name} on ForeverDB`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="size-3" />
                </a>
              </button>
            </li>
          ))}
        </ul>
      )}

      {sets.length === 0 && committed.length >= 2 && !searchQuery.isLoading && (
        <p className="intel-muted">No sets found for "{committed}".</p>
      )}

      {selectedId && (
        <div>
          {detailQuery.isLoading && (
            <p className="intel-muted flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Loading set details…
            </p>
          )}
          {detail && (
            <div className="rounded-lg border border-border/50 bg-background/70 p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-semibold text-foreground">{detail.name}</p>
                {equippedPieceCount > 0 && (
                  <span className="text-xs font-semibold text-green-400">
                    {equippedPieceCount}/{(detail.pieces ?? []).length} equipped
                  </span>
                )}
              </div>

              {/* Set bonuses */}
              {Array.isArray(detail.bonuses) && detail.bonuses.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase">Set bonuses</p>
                  <ul className="space-y-1">
                    {detail.bonuses.map((b, i) => (
                      <li key={i} className="text-xs">
                        <span className="text-primary font-medium">({b.pieces})</span>{" "}
                        <span className="text-foreground/90">{b.description}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pieces */}
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase">Pieces</p>
                <ul className="space-y-0.5">
                  {(Array.isArray(detail.pieces) ? detail.pieces : []).map((p) => {
                    const isEquipped = equippedIds.has(p.itemId);
                    return (
                      <li key={p.itemId} className="flex items-center gap-2 text-xs">
                        {isEquipped && (
                          <CheckCircle2 className="size-3.5 text-green-400 shrink-0" />
                        )}
                        {!isEquipped && (
                          <span className="size-3.5 shrink-0" />
                        )}
                        <span className={cn("flex-1 truncate", isEquipped ? "text-green-400" : "text-foreground/80")}>
                          {p.name}
                        </span>
                        <span className="text-muted-foreground capitalize">{p.slot}</span>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                          aria-label={`${p.name} on ForeverDB`}
                        >
                          <ExternalLink className="size-3" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
          {detailData && !detailData.ok && (
            <p className="intel-muted text-destructive">{detailData.reason}</p>
          )}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Item set data from{" "}
        <a href="https://foreverdb.net" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
          ForeverDB.net
        </a>
      </p>
    </section>
  );
}
