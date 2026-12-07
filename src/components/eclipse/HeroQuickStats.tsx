import { ClassChip } from "@/components/eclipse/ClassChip";
import { SyncStamp } from "@/components/eclipse/SyncStamp";
import type { Hero } from "@/lib/journey-types";

/** Compact factual roster strip for Heroes chrome. */
export function HeroQuickStats({ hero }: { hero: Hero }) {
  return (
    <div className="space-y-1.5">
      <div className="eclipse-chip-row">
        <span className="eclipse-chip">
          {hero.level != null ? `Level ${hero.level}` : "Level —"}
        </span>
        <ClassChip className={hero.className} label={hero.className} />
        {hero.itemLevel != null && <span className="eclipse-chip">ilvl {hero.itemLevel}</span>}
        {hero.faction && hero.faction !== "NEUTRAL" && (
          <span className="eclipse-chip">{hero.faction === "HORDE" ? "Horde" : "Alliance"}</span>
        )}
        {hero.realm && <span className="eclipse-chip">{hero.realm}</span>}
      </div>
      <SyncStamp at={hero.lastSyncedAt} />
    </div>
  );
}
