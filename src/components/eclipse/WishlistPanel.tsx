/**
 * Gear Wishlist — shows pinned items from the Item Explorer.
 * Grouped by slot for easy scanning.
 */
import { useEffect, useState } from "react";
import { ExternalLink, Heart, HeartOff, Trash2 } from "lucide-react";

import {
  loadWishlist,
  removeFromWishlist,
  clearWishlist,
  wishlistBySlot,
  type WishlistEntry,
} from "@/lib/eclipse-wishlist";
import { cn } from "@/lib/utils";

function qualityStyle(qualityId: number): string {
  switch (qualityId) {
    case 2: return "text-green-500";
    case 3: return "text-blue-400";
    case 4: return "text-purple-400";
    case 5: return "text-yellow-400";
    default: return "text-muted-foreground";
  }
}

function slotLabel(slot: string | null): string {
  if (!slot) return "Other";
  return slot.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/2$/, " (2nd)");
}

export function WishlistPanel() {
  const [entries, setEntries] = useState<WishlistEntry[]>([]);

  useEffect(() => {
    setEntries(loadWishlist());
  }, []);

  function handleRemove(itemId: number) {
    setEntries(removeFromWishlist(itemId));
  }

  function handleClear() {
    clearWishlist();
    setEntries([]);
  }

  if (entries.length === 0) {
    return (
      <div className="intel-panel">
        <div className="flex items-center gap-2 mb-2">
          <Heart className="size-4 text-gold" aria-hidden />
          <p className="intel-kicker">Gear Wishlist</p>
        </div>
        <p className="intel-muted mt-1">
          No wishlist items yet. Use the Item Explorer to add items you want.
        </p>
        <p className="intel-muted mt-1 text-[11px]">
          Items saved here are stored on this device only — not synced to your hero.
        </p>
      </div>
    );
  }

  const bySlot = wishlistBySlot(entries);
  const slots = Array.from(bySlot.entries()).sort(([a], [b]) => a.localeCompare(b));

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Heart className="size-4 text-gold shrink-0" aria-hidden />
          <div>
            <p className="intel-kicker">Gear Wishlist</p>
            <h2 className="intel-title text-base">{entries.length} saved items</h2>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="intel-mini-btn flex items-center gap-1"
          aria-label="Clear all wishlist items"
        >
          <Trash2 className="size-3" />
          Clear all
        </button>
      </div>

      {slots.map(([slot, items]) => (
        <div key={slot}>
          <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
            {slotLabel(slot)}
          </p>
          <ul className="space-y-1">
            {items.map((entry) => (
              <li
                key={entry.itemId}
                className="flex items-center gap-2 rounded-lg border border-border/40 px-3 py-1.5"
              >
                {entry.iconUrl ? (
                  <img
                    src={entry.iconUrl}
                    alt=""
                    width={24}
                    height={24}
                    className="rounded shrink-0"
                  />
                ) : (
                  <span className="size-6 rounded bg-muted shrink-0" />
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm font-medium", qualityStyle(entry.qualityId))}>
                    {entry.itemName}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    ilvl {entry.itemLevel} · {entry.quality}
                  </span>
                </span>
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-primary hover:text-primary/80"
                  aria-label={`View ${entry.itemName} on ForeverDB`}
                >
                  <ExternalLink className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => handleRemove(entry.itemId)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove ${entry.itemName} from wishlist`}
                >
                  <HeartOff className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <p className="text-[11px] text-muted-foreground">
        Wishlist is device-local. Data from{" "}
        <a href="https://foreverdb.net" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
          ForeverDB.net
        </a>
        .
      </p>
    </section>
  );
}
