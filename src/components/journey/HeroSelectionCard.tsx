import { Check, Shield } from "lucide-react";

import { CharacterPortrait } from "@/components/wow/CharacterPortrait";
import { FactionBackdrop } from "@/components/wow/FactionBackdrop";
import { characterFullName, type Character } from "@/lib/wow-types";
import { cn } from "@/lib/utils";

/** Interactive Forever hero card — select to glow, then add to the journey. */
export function HeroSelectionCard({
  character,
  selected,
  onSelect,
}: {
  character: Character;
  selected: boolean;
  onSelect: () => void;
}) {
  const label = characterFullName(character);
  const factionLabel =
    character.faction === "HORDE"
      ? "Horde"
      : character.faction === "ALLIANCE"
        ? "Alliance"
        : "Neutral";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Select ${label}`}
      className={cn(
        "group relative w-full max-w-sm overflow-hidden rounded-2xl border text-left transition-all duration-300",
        selected
          ? "scale-[1.02] border-primary shadow-glow ring-2 ring-primary/70"
          : "border-border/60 shadow-soft hover:border-primary/50 hover:shadow-glow",
      )}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-background sm:aspect-[3/4]">
        {character.renderUrl ? (
          <CharacterPortrait character={character} />
        ) : (
          <>
            <FactionBackdrop faction={character.faction} />
            <div className="absolute inset-0 flex items-center justify-center">
              <Shield className="size-12 text-primary/70" aria-hidden />
            </div>
          </>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background via-background/80 to-transparent" />
      </div>

      <div className="relative space-y-1.5 bg-card/90 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold text-gold">{label}</p>
            <p className="truncate text-xs text-muted-foreground">
              Level {character.level} {character.race} {character.className}
              {character.spec ? ` · ${character.spec}` : ""}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
              character.faction === "HORDE"
                ? "bg-destructive/20 text-destructive"
                : character.faction === "ALLIANCE"
                  ? "bg-accent/20 text-accent"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {factionLabel}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {character.realm}
          {character.itemLevel != null ? ` · iLvl ${character.itemLevel}` : ""}
        </p>
      </div>

      {selected && (
        <span className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow">
          <Check className="size-4" aria-hidden />
        </span>
      )}
    </button>
  );
}
