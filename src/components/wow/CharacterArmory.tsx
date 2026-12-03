import {
  Component,
  lazy,
  Suspense,
  useState,
  type CSSProperties,
  type ErrorInfo,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Crown, Clock, Info, Sparkles, Swords, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { ItemInspectPanel } from "./ItemInspectPanel";

const CharacterViewer = lazy(() => import("./CharacterViewer"));

function moveStageLight(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches
  )
    return;
  const stage = event.currentTarget;
  const bounds = stage.getBoundingClientRect();
  stage.style.setProperty("--light-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
  stage.style.setProperty("--light-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
}

function Stage() {
  return (
    <div className="flex h-full items-center justify-center" role="status">
      <span className="sr-only">Loading character</span>
      <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
    </div>
  );
}

export function ArmoryLoading() {
  return (
    <div className="flex h-full min-h-56 flex-col gap-2.5" role="status" aria-busy="true">
      <span className="sr-only">Loading the armory</span>
      <div className="h-14 shrink-0 animate-pulse rounded-xl bg-surface sm:h-16" />
      <div className="grid min-h-0 flex-1 grid-cols-[auto_1fr_auto] gap-2">
        <div className="flex w-11 flex-col justify-between gap-1">
          {LEFT_SLOTS.map((slot) => (
            <div key={slot} className="aspect-square animate-pulse rounded-lg bg-surface" />
          ))}
        </div>
        <div className="min-h-0 animate-pulse rounded-xl bg-surface" />
        <div className="flex w-11 flex-col justify-between gap-1">
          {RIGHT_SLOTS.map((slot) => (
            <div key={slot} className="aspect-square animate-pulse rounded-lg bg-surface" />
          ))}
        </div>
      </div>
      <div className="h-11 shrink-0 animate-pulse rounded-xl bg-surface" />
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
      {slots.map((slot, i) => {
        const item = character.items.find((it) => it.slot === slot);
        return (
          <SlotIcon
            key={`${slot}-${item?.iconUrl ?? ""}`}
            slotLabel={SLOT_LABELS[slot]}
            item={item}
            selected={selected === slot}
            delay={(offset + i) * 20}
            onSelect={() => onSelect(slot)}
          />
        );
      })}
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
      className="animate-rise-in flex h-full min-h-fit flex-col gap-2 sm:gap-3"
    >
      {/* Compact identity strip */}
      <div
        className="panel-ascended edge-lit flex shrink-0 items-center gap-2 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2"
        data-class={character.className.toLowerCase()}
      >
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ring-2 sm:size-11 sm:text-lg",
            isHorde
              ? "bg-horde/15 text-horde ring-horde/50"
              : "bg-alliance/15 text-alliance ring-alliance/50",
          )}
          style={{
            boxShadow: `0 0 20px -6px color-mix(in oklab, var(--class-light, var(--primary)) 45%, transparent)`,
          }}
        >
          {character.level}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
            <h2 className="max-w-full break-words text-base font-bold text-gold sm:text-2xl">
              {displayName}
            </h2>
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
          <p className="text-[11px] text-muted-foreground sm:text-sm">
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
      <div className="panel-ascended flex min-h-fit flex-1 flex-col p-1 sm:p-1.5">
        <div className="grid min-h-[max(15rem,34dvh)] flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-1 sm:gap-1.5">
          <SlotColumn
            slots={LEFT_SLOTS}
            character={character}
            selected={selectedSlot}
            onSelect={selectSlot}
            offset={0}
          />

          <div
            className="portrait-stage relative min-h-0 overflow-hidden rounded-xl border border-border/60 shadow-float"
            data-class={character.className.toLowerCase()}
            onPointerMove={moveStageLight}
          >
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
                <p className="pointer-events-none absolute bottom-2 inset-x-1.5 z-20 mx-auto w-fit rounded-full bg-background/85 px-2 py-1 text-center text-[10px] text-foreground/90">
                  Drag to rotate <span className="pointer-coarse:hidden">· scroll to zoom</span>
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
          {WEAPON_SLOTS.map((slot, i) => {
            const item = character.items.find((it) => it.slot === slot);
            return (
              <SlotIcon
                key={`${slot}-${item?.iconUrl ?? ""}`}
                slotLabel={SLOT_LABELS[slot]}
                item={item}
                selected={selectedSlot === slot}
                delay={(16 + i) * 20}
                onSelect={() => selectSlot(slot)}
              />
            );
          })}
        </div>
      </div>

      {/* Selected item — single compact inspect row */}
      {selectedSlot && (
        <div className="flex shrink-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <ItemCard
              key={`${selectedSlot}-${selectedItem?.iconUrl ?? ""}`}
              slotLabel={SLOT_LABELS[selectedSlot]}
              item={selectedItem}
              delay={0}
              compact
            />
          </div>
          {selectedItem && (
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  aria-label="View item details"
                  className="h-11 min-w-11 px-2.5 sm:px-4"
                >
                  <Info aria-hidden />
                  <span>Details</span>
                </Button>
              </DialogTrigger>
              <DialogContent
                variant="sheet"
                className="item-details item-inspect-dialog"
                style={
                  {
                    ["--quality-ring" as string]:
                      selectedItem.quality === "ARTIFACT" || selectedItem.quality === "LEGENDARY"
                        ? "var(--quality-legendary)"
                        : selectedItem.quality === "HEIRLOOM"
                          ? "var(--quality-rare)"
                          : `var(--quality-${selectedItem.quality.toLowerCase()})`,
                  } as CSSProperties
                }
              >
                <DialogTitle className="sr-only">{selectedItem.name}</DialogTitle>
                <DialogDescription className="sr-only">
                  {SLOT_LABELS[selectedSlot]}
                  {selectedItem.itemLevel != null
                    ? ` · Item level ${selectedItem.itemLevel}`
                    : ""}
                </DialogDescription>
                <ItemInspectPanel item={selectedItem} />
              </DialogContent>
            </Dialog>
          )}
        </div>
      )}
    </section>
  );
}
