import type { Hero } from "@/lib/journey-types";

/** Compact factual roster strip for Heroes chrome. */
export function HeroQuickStats({ hero }: { hero: Hero }) {
  return (
    <div className="eclipse-chip-row">
      <span className="eclipse-chip">
        {hero.level != null ? `Level ${hero.level}` : "Level —"}
      </span>
      {hero.className && <span className="eclipse-chip">{hero.className}</span>}
      {hero.itemLevel != null && <span className="eclipse-chip">ilvl {hero.itemLevel}</span>}
      {hero.faction && hero.faction !== "NEUTRAL" && (
        <span className="eclipse-chip">{hero.faction === "HORDE" ? "Horde" : "Alliance"}</span>
      )}
    </div>
  );
}
