/**
 * Gear Gap Analysis — compares equipped items vs ForeverDB BiS per slot.
 * Shows upgrade potential clearly: green (at BiS), yellow (close), red (gap).
 */
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, CheckCircle2, ExternalLink, Loader2, Minus, TrendingUp } from "lucide-react";

import { fdbGetHeroBisFn } from "@/lib/foreverdb.functions";
import type { FdbBisSlot } from "@/lib/foreverdb.functions";
import { cn } from "@/lib/utils";
import type { EquippedItem } from "@/lib/wow-types";

interface GearGapProps {
  className: string;
  spec: string | null | undefined;
  level?: number | null;
  equipped: EquippedItem[];
}

type GapStatus = "bis" | "close" | "upgrade" | "empty";

function getGapStatus(equippedIlvl: number | null, bisIlvl: number): GapStatus {
  if (equippedIlvl == null) return "empty";
  const diff = bisIlvl - equippedIlvl;
  if (diff <= 0) return "bis";
  if (diff <= 5) return "close";
  return "upgrade";
}

function GapIcon({ status }: { status: GapStatus }) {
  if (status === "bis") return <CheckCircle2 className="size-4 text-green-400 shrink-0" />;
  if (status === "close") return <Minus className="size-4 text-yellow-400 shrink-0" />;
  if (status === "upgrade") return <ArrowUp className="size-4 text-blue-400 shrink-0" />;
  return <TrendingUp className="size-4 text-muted-foreground shrink-0" />;
}

function gapLabel(status: GapStatus, diff: number): string {
  if (status === "bis") return "At BiS";
  if (status === "close") return `+${diff} ilvl available`;
  if (status === "upgrade") return `+${diff} ilvl upgrade`;
  return "Not equipped";
}

function slotLabel(slot: string): string {
  return slot
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/2$/, " (2nd)");
}

export function GearGapAnalysis({ className, spec, level, equipped }: GearGapProps) {
  const getBis = useServerFn(fdbGetHeroBisFn);

  const equippedMap = new Map<string, EquippedItem>();
  for (const item of equipped) {
    // Map WoW slot names to ForeverDB slot keys
    const fdbSlot = mapWowSlotToFdb(item.slot);
    if (fdbSlot) equippedMap.set(fdbSlot, item);
  }

  const bisQuery = useQuery({
    queryKey: ["fdb-bis-gap", className, spec, level],
    queryFn: () => {
      const data: { className: string; spec?: string; level?: number } = { className };
      if (spec) data.spec = spec;
      if (level != null) data.level = level;
      return getBis({ data });
    },
    staleTime: 1000 * 60 * 10,
    enabled: Boolean(className && spec),
  });

  if (!className || !spec) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Gear Gap Analysis</p>
        <p className="intel-muted mt-2">Select a hero with a known spec to compare gear vs BiS.</p>
      </div>
    );
  }

  if (bisQuery.isLoading) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Gear Gap Analysis</p>
        <p className="intel-muted mt-2 flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Loading ForeverDB BiS for comparison…
        </p>
      </div>
    );
  }

  if (!bisQuery.data?.ok) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Gear Gap Analysis</p>
        <p className="intel-muted mt-2">
          {bisQuery.data?.reason ?? "BiS data not available for this spec."}
        </p>
      </div>
    );
  }

  const { bis } = bisQuery.data;
  const rawSlots = (Array.isArray(bis?.slots) ? bis.slots : []).filter(
    (s): s is FdbBisSlot & { best: NonNullable<FdbBisSlot["best"]> } =>
      Boolean(s?.best && typeof s.best === "object" && s.best.name != null && s.best.itemLevel != null),
  );

  // Sort slots: upgrades first, then close, then at BiS, then empty
  const slots = [...rawSlots].sort((a, b) => {
    const aEquip = equippedMap.get(a.slot);
    const bEquip = equippedMap.get(b.slot);
    const aStatus = getGapStatus(aEquip?.itemLevel ?? null, a.best.itemLevel);
    const bStatus = getGapStatus(bEquip?.itemLevel ?? null, b.best.itemLevel);
    const order = { upgrade: 0, empty: 1, close: 2, bis: 3 } as const;
    return order[aStatus] - order[bStatus];
  });

  const upgradeCount = slots.filter((s) => {
    const equip = equippedMap.get(s.slot);
    return getGapStatus(equip?.itemLevel ?? null, s.best.itemLevel) === "upgrade";
  }).length;

  const bisCount = slots.filter((s) => {
    const equip = equippedMap.get(s.slot);
    return getGapStatus(equip?.itemLevel ?? null, s.best.itemLevel) === "bis";
  }).length;

  if (!slots.length) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Gear Gap Analysis</p>
        <p className="intel-muted mt-2">No usable BiS slots returned for this spec.</p>
      </div>
    );
  }

  return (
    <section className="intel-panel space-y-3">
      <div>
        <p className="intel-kicker">Gear Gap Analysis</p>
        <h2 className="intel-title text-base">
          {bis.spec} vs equipped
        </h2>
        <div className="mt-2 flex gap-4 text-sm">
          <span>
            <strong className="text-green-400">{bisCount}</strong>
            <span className="ml-1 text-muted-foreground">at BiS</span>
          </span>
          <span>
            <strong className="text-blue-400">{upgradeCount}</strong>
            <span className="ml-1 text-muted-foreground">upgrades available</span>
          </span>
        </div>
      </div>

      <ul className="space-y-1">
        {slots.map((slot) => {
          const equip = equippedMap.get(slot.slot);
          const status = getGapStatus(equip?.itemLevel ?? null, slot.best.itemLevel);
          const diff = equip?.itemLevel != null
            ? slot.best.itemLevel - equip.itemLevel
            : slot.best.itemLevel;

          return (
            <li
              key={slot.slot}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3 py-2",
                status === "bis"
                  ? "border-green-500/20 bg-green-500/5"
                  : status === "upgrade"
                    ? "border-blue-500/20 bg-blue-500/5"
                    : status === "close"
                      ? "border-yellow-500/20 bg-yellow-500/5"
                      : "border-border/30",
              )}
            >
              <GapIcon status={status} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-foreground">
                  {slotLabel(slot.slot)}
                </p>
                {equip ? (
                  <p className="text-[11px] text-muted-foreground truncate">
                    {equip.name} · ilvl {equip.itemLevel}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">Not equipped</p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-medium text-foreground">
                  {(slot.best.name ?? "Unknown").length > 20
                    ? (slot.best.name ?? "Unknown").slice(0, 18) + "…"
                    : (slot.best.name ?? "Unknown")}
                </p>
                <p className={cn(
                  "text-[11px]",
                  status === "bis" ? "text-green-400" : status === "upgrade" ? "text-blue-400" : "text-yellow-400",
                )}>
                  {gapLabel(status, diff)}
                </p>
              </div>
              {slot.best.url ? (
                <a
                  href={slot.best.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-primary hover:text-primary/80"
                  aria-label={`View ${slot.best.name} on ForeverDB`}
                >
                  <ExternalLink className="size-3" />
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>

      <p className="text-[11px] text-muted-foreground">
        BiS from{" "}
        <a
          href="https://foreverdb.net"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          ForeverDB.net
        </a>{" "}
        · Equipped data from your hero's armory snapshot.
      </p>
    </section>
  );
}

/** Map WoW slot types (from armory) to ForeverDB slot keys */
function mapWowSlotToFdb(slot: string): string | null {
  const map: Record<string, string | null> = {
    HEAD: "head",
    NECK: "neck",
    SHOULDER: "shoulders",
    BACK: "back",
    CHEST: "chest",
    WRIST: "wrists",
    HANDS: "hands",
    WAIST: "waist",
    LEGS: "legs",
    FEET: "feet",
    FINGER_1: "finger",
    FINGER_2: "finger2",
    TRINKET_1: "trinket",
    TRINKET_2: "trinket2",
    MAIN_HAND: "main-hand",
    OFF_HAND: "off-hand",
    RANGED: "ranged",
    TABARD: null,
    SHIRT: null,
  };
  const mapped = map[slot];
  if (mapped === null) return null; // non-gear slot (tabard, shirt)
  return mapped ?? slot.toLowerCase().replace(/_/g, "-");
}
