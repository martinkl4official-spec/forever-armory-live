import { Component, lazy, Suspense, useState, type ErrorInfo, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Crown, Clock, Sparkles, Swords, UserRound } from "lucide-react";

import { chooseHands, chooseModel } from "@/lib/character-model";
import { cn } from "@/lib/utils";
import {
  LEFT_SLOTS,
  RIGHT_SLOTS,
  SLOT_LABELS,
  WEAPON_SLOTS,
  characterFullName,
  type Character,
  type SlotType,
} from "@/lib/wow-types";
import { CharacterPortrait } from "./CharacterPortrait";
import { FactionBackdrop } from "./FactionBackdrop";
import { ItemCard, SlotIcon } from "./ItemCard";

const CharacterViewer = lazy(() => import("./CharacterViewer"));

function Stage() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
    </div>
  );
}

function ModelFallback() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <UserRound className="size-5" aria-hidden />
      </div>
      <p className="text-xs font-medium text-foreground">3D figure unavailable</p>
      <p className="max-w-[11rem] text-[10px] text-muted-foreground">
        Gear icons still work beside the stage.
      </p>
    </div>
  );
}

class ViewerErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("3D character viewer failed", error, info.componentStack);
  }

  override render() {
    if (this.state.failed) return <ModelFallback />;
    return this.props.children;
  }
}

function SlotColumn({
  slots,
  character,
  selected,
  onSelect,
  offset,
}: {
  slots: SlotType[];
  character: Character;
  selected: SlotType | null;
  onSelect: (slot: SlotType) => void;
  offset: number;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-between gap-0.5 py-0.5">
      {slots.map((slot, i) => (
        <SlotIcon
          key={slot}
          slotLabel={SLOT_LABELS[slot]}
          item={character.items.find((it) => it.slot === slot)}
          selected={selected === slot}
          delay={(offset + i) * 20}
          onSelect={() => onSelect(slot)}
        />
      ))}
    </div>
  );
}

export function CharacterArmory({
  character,
  source,
}: {
  character: Character;
  source: "blizzard" | "sample";
}) {
  const model = chooseModel(character.race, character.className);
  const hands = chooseHands(character);
  const isHorde = character.faction === "HORDE";
  const equipped = character.items.length;
  const displayName = characterFullName(character);
  const lastSeen = character.lastLogin
    ? new Date(character.lastLogin).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : null;

  const [selectedSlot, setSelectedSlot] = useState<SlotType | null>(
    () => character.items[0]?.slot ?? LEFT_SLOTS[0] ?? null,
  );

  function selectSlot(slot: SlotType) {
    setSelectedSlot((prev) => (prev === slot ? null : slot));
  }

  const selectedItem = selectedSlot
    ? character.items.find((it) => it.slot === selectedSlot)
    : undefined;

  return (
    <section
      aria-label={`${displayName} armory`}
      className="flex h-full min-h-0 flex-col gap-1.5 animate-rise-in"
    >
      {/* Compact identity strip */}
      <div className="panel flex shrink-0 items-center gap-2 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ring-2 sm:size-11 sm:text-lg",
            isHorde
              ? "bg-horde/15 text-horde ring-horde/50"
              : "bg-alliance/15 text-alliance ring-alliance/50",
          )}
        >
          {character.level}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
            <h2 className="truncate text-base font-bold text-gold sm:text-xl">{displayName}</h2>
            {character.guild && (
              <span className="truncate text-[10px] text-accent sm:text-xs">
                &lt;{character.guild}&gt;
              </span>
            )}
            {source === "sample" && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                Sample
              </span>
            )}
          </div>
          <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
            {character.race}{" "}
            <span className="font-semibold text-foreground">
              {character.spec ? `${character.spec} ` : ""}
              {character.className}
            </span>
            <span> · {character.realm}</span>
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex md:gap-3">
          {[
            { icon: Sparkles, label: "ilvl", value: character.itemLevel ?? "—" },
            { icon: Swords, label: "Gear", value: `${equipped}/19` },
            { icon: Clock, label: "Seen", value: lastSeen ?? "—" },
          ].map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="min-w-[3.5rem] rounded-lg bg-background/50 px-2 py-1 text-center shadow-inner"
            >
              <Icon className="mx-auto size-3 text-primary" aria-hidden />
              <p className="truncate text-xs font-semibold leading-tight text-foreground">
                {value}
              </p>
              <p className="text-[8px] uppercase tracking-wider text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 gap-1.5 sm:hidden">
          <span className="rounded-md bg-background/50 px-1.5 py-1 text-[10px] font-semibold text-foreground">
            ilvl {character.itemLevel ?? "—"}
          </span>
          <span className="rounded-md bg-background/50 px-1.5 py-1 text-[10px] font-semibold text-foreground">
            {equipped}/19
          </span>
        </div>
      </div>

      {/* Paperdoll fills remaining height */}
      <div className="panel flex min-h-0 flex-1 flex-col overflow-hidden p-1 sm:p-1.5">
        <div className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-1 sm:gap-1.5">
          <SlotColumn
            slots={LEFT_SLOTS}
            character={character}
            selected={selectedSlot}
            onSelect={selectSlot}
            offset={0}
          />

          <div className="relative min-h-0 overflow-hidden rounded-xl border border-border/40 shadow-float">
            <div className="absolute left-1.5 top-1.5 z-20 flex items-center gap-1 rounded-full bg-background/65 px-2 py-0.5 text-[9px] text-muted-foreground backdrop-blur sm:left-2 sm:top-2 sm:text-[10px]">
              <Crown
                className={cn("size-2.5 sm:size-3", isHorde ? "text-horde" : "text-alliance")}
                aria-hidden
              />
              {isHorde ? "Horde" : character.faction === "ALLIANCE" ? "Alliance" : "Neutral"}
            </div>
            {character.renderUrl ? (
              <CharacterPortrait character={character} />
            ) : (
              <>
                <FactionBackdrop faction={character.faction} />
                <p className="absolute bottom-2 left-1/2 z-20 max-w-[90%] -translate-x-1/2 truncate rounded-full bg-background/65 px-2 py-0.5 text-center text-[9px] text-muted-foreground backdrop-blur sm:text-[10px]">
                  Drag to rotate · scroll to zoom
                </p>
                <ClientOnly fallback={<Stage />}>
                  <ViewerErrorBoundary>
                    <Suspense fallback={<Stage />}>
                      <CharacterViewer
                        model={model}
                        right={hands.right}
                        left={hands.left}
                        faction={character.faction}
                      />
                    </Suspense>
                  </ViewerErrorBoundary>
                </ClientOnly>
              </>
            )}
          </div>

          <SlotColumn
            slots={RIGHT_SLOTS}
            character={character}
            selected={selectedSlot}
            onSelect={selectSlot}
            offset={8}
          />
        </div>

        <div className="mt-1 flex shrink-0 items-center justify-center gap-1 sm:mt-1.5 sm:gap-1.5">
          {WEAPON_SLOTS.map((slot, i) => (
            <SlotIcon
              key={slot}
              slotLabel={SLOT_LABELS[slot]}
              item={character.items.find((it) => it.slot === slot)}
              selected={selectedSlot === slot}
              delay={(16 + i) * 20}
              onSelect={() => selectSlot(slot)}
            />
          ))}
        </div>
      </div>

      {/* Selected item — single compact inspect row */}
      {selectedSlot && (
        <div className="shrink-0">
          <ItemCard
            key={selectedSlot}
            slotLabel={SLOT_LABELS[selectedSlot]}
            item={selectedItem}
            delay={0}
            compact
          />
        </div>
      )}
    </section>
  );
}
