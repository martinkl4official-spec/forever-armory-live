/**
 * BiS Panel — ForeverDB Best-in-Slot for a hero's spec.
 * Defensive against incomplete API payloads (missing best / arrays).
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Shield, Star } from "lucide-react";

import { fdbGetHeroBisFn } from "@/lib/foreverdb.functions";
import type { FdbBisSlot } from "@/lib/foreverdb.functions";
import { cn } from "@/lib/utils";

const SLOT_ORDER = [
  "head", "neck", "shoulders", "back", "chest", "wrists",
  "hands", "waist", "legs", "feet",
  "finger", "finger2",
  "trinket", "trinket2",
  "main-hand", "off-hand", "ranged",
];

type BisBest = NonNullable<FdbBisSlot["best"]>;

function sortSlots(slots: FdbBisSlot[]): FdbBisSlot[] {
  return [...slots].sort((a, b) => {
    const ai = SLOT_ORDER.indexOf(a.slot);
    const bi = SLOT_ORDER.indexOf(b.slot);
    if (ai === -1 && bi === -1) return String(a.slot ?? "").localeCompare(String(b.slot ?? ""));
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

function qualityClass(qualityId: number | null | undefined): string {
  switch (qualityId) {
    case 1: return "text-muted-foreground";
    case 2: return "text-green-500";
    case 3: return "text-blue-400";
    case 4: return "text-purple-400";
    case 5: return "text-yellow-400";
    default: return "text-foreground";
  }
}

function EaseChip({ ease }: { ease: string | null | undefined }) {
  const value = (ease ?? "unknown").toLowerCase();
  const cls =
    value === "easy"
      ? "bg-green-500/15 text-green-400"
      : value.includes("effort")
        ? "bg-yellow-500/15 text-yellow-400"
        : "bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium", cls)}>
      {ease ?? "—"}
    </span>
  );
}

function hasBest(slot: FdbBisSlot): slot is FdbBisSlot & { best: BisBest } {
  return Boolean(slot?.best && typeof slot.best === "object" && slot.best.name);
}

interface BiSPanelProps {
  className: string;
  spec: string | null | undefined;
  level?: number | null;
  heroId?: string;
  compact?: boolean;
}

export function BiSPanel({ className, spec, level, compact = false }: BiSPanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const getBis = useServerFn(fdbGetHeroBisFn);

  const query = useQuery({
    queryKey: ["fdb-bis", className, spec, level],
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
        <p className="intel-kicker">Best in Slot</p>
        <p className="intel-muted mt-2">Select a hero with a known spec to see ForeverDB BiS.</p>
      </div>
    );
  }

  if (query.isLoading) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Best in Slot</p>
        <p className="intel-muted mt-2 flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Loading ForeverDB BiS for {className} / {spec}…
        </p>
      </div>
    );
  }

  if (!query.data?.ok) {
    const reason = query.data?.reason ?? query.error?.message ?? "Could not load BiS data.";
    if (reason.includes("No BiS spec")) {
      return (
        <div className="intel-panel">
          <p className="intel-kicker">Best in Slot</p>
          <p className="intel-muted mt-2">
            ForeverDB doesn&apos;t have a BiS list for{" "}
            <strong className="text-foreground">
              {className} / {spec}
            </strong>{" "}
            yet.
          </p>
        </div>
      );
    }
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Best in Slot</p>
        <p className="intel-muted mt-2 text-destructive">{reason}</p>
      </div>
    );
  }

  const { bis, build, specId } = query.data;
  const rawSlots = Array.isArray(bis?.slots) ? bis.slots : [];
  const slots = sortSlots(rawSlots).filter(hasBest);

  if (!slots.length) {
    return (
      <div className="intel-panel">
        <p className="intel-kicker">Best in Slot</p>
        <p className="intel-muted mt-2">
          BiS response for {bis?.class ?? className} / {bis?.spec ?? spec} had no usable slots.
        </p>
      </div>
    );
  }

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="intel-kicker">Best in Slot</p>
          <h2 className="intel-title text-base">
            {bis.class} — {bis.spec}
          </h2>
          <p className="intel-muted mt-0.5">
            {bis.role ?? "—"} · {(bis.mode ?? "pve").toUpperCase()} · Level {bis.level ?? "—"}
            {build ? ` · build ${build}` : ""}
          </p>
        </div>
        {specId && (
          <a
            href={`https://foreverdb.net/bis/${encodeURIComponent(specId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 opacity-70 hover:opacity-100"
            aria-label="View BiS on ForeverDB"
          >
            <ExternalLink className="size-4" />
          </a>
        )}
      </div>

      <ul className="space-y-1">
        {slots.map((s) => {
          const isExpanded = expanded === s.slot;
          const alternatives = Array.isArray(s.alternatives) ? s.alternatives : [];
          const enhancements = Array.isArray(s.enhancements) ? s.enhancements : [];
          return (
            <li key={s.slot}>
              <button
                type="button"
                className={cn(
                  "w-full rounded-lg border border-border/40 px-3 py-2 text-left transition-colors hover:border-border",
                  isExpanded && "border-primary/40 bg-primary/5",
                )}
                onClick={() => setExpanded(isExpanded ? null : s.slot)}
              >
                <div className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-[11px] text-muted-foreground capitalize">
                    {String(s.slot).replace(/-/g, " ")}
                  </span>
                  <span className={cn("flex-1 truncate text-sm font-medium", qualityClass(s.best.quality))}>
                    {s.best.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    ilvl {s.best.itemLevel ?? "—"}
                  </span>
                  {s.best.seenInForever && (
                    <Star className="size-3 shrink-0 text-gold fill-gold" aria-label="Seen in Forever" />
                  )}
                  <EaseChip ease={s.best.ease} />
                </div>

                {isExpanded && (
                  <div className="mt-2 space-y-1 border-t border-border/30 pt-2">
                    {alternatives.length > 0 && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold text-muted-foreground">
                          Alternatives
                        </p>
                        <ul className="space-y-0.5">
                          {alternatives.map((alt) => (
                            <li
                              key={alt.itemId ?? alt.name}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span className={cn("flex-1 truncate", qualityClass(alt.quality))}>
                                {alt.name ?? "Unknown"}
                              </span>
                              <span className="text-muted-foreground">
                                ilvl {alt.itemLevel ?? "—"}
                              </span>
                              {alt.percentBelowBest != null && (
                                <span className="text-muted-foreground">
                                  −{alt.percentBelowBest}%
                                </span>
                              )}
                              <EaseChip ease={alt.ease} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {enhancements.length > 0 && (
                      <div className="mt-1.5">
                        <p className="mb-1 text-[11px] font-semibold text-muted-foreground">
                          Best {enhancements[0]?.kind ?? "enhancement"}
                        </p>
                        {enhancements.slice(0, 2).map((e) => {
                          const hard = Array.isArray(e.hardToGet) ? e.hardToGet : [];
                          return (
                            <p key={e.id ?? e.name} className="text-xs text-foreground/80">
                              {e.name}{e.effect ? ` — ${e.effect}` : ""}
                              {hard.length > 0 && (
                                <span className="ml-1 text-muted-foreground">
                                  ({hard[0]})
                                </span>
                              )}
                            </p>
                          );
                        })}
                      </div>
                    )}

                    {s.best.url && (
                      <a
                        href={s.best.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="size-3" />
                        View on ForeverDB
                      </a>
                    )}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!compact && (
        <p className="text-[11px] text-muted-foreground">
          <a
            href="https://foreverdb.net"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            Data from ForeverDB.net
          </a>{" "}
          · Level {bis.level ?? "—"} BiS · Not affiliated with Blizzard.
        </p>
      )}
    </section>
  );
}

/** Compact BiS summary widget for Heroes page */
export function BiSSummaryWidget({
  className,
  spec,
  level,
}: {
  className: string;
  spec: string | null | undefined;
  level?: number | null;
}) {
  const getBis = useServerFn(fdbGetHeroBisFn);

  const query = useQuery({
    queryKey: ["fdb-bis-summary", className, spec, level],
    queryFn: () => {
      const data: { className: string; spec?: string; level?: number } = { className };
      if (spec) data.spec = spec;
      if (level != null) data.level = level;
      return getBis({ data });
    },
    staleTime: 1000 * 60 * 10,
    enabled: Boolean(className && spec),
  });

  if (!className || !spec) return null;
  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/30 px-3 py-2">
        <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
        <span className="text-xs text-muted-foreground">Loading BiS…</span>
      </div>
    );
  }
  if (!query.data?.ok) return null;

  const { bis } = query.data;
  const slots = (Array.isArray(bis?.slots) ? bis.slots : []).filter(hasBest).slice(0, 4);
  if (!slots.length) return null;

  return (
    <div className="rounded-lg border border-border/40 bg-background/60 p-3">
      <div className="mb-2 flex items-center gap-2">
        <Shield className="size-3.5 text-gold" aria-hidden />
        <span className="text-xs font-semibold text-foreground">
          {bis.spec} BiS{" "}
          <span className="font-normal text-muted-foreground">· ForeverDB</span>
        </span>
      </div>
      <div className="space-y-1">
        {slots.map((s) => (
          <div key={s.slot} className="flex items-center gap-2 text-xs">
            <span className="w-16 shrink-0 text-muted-foreground capitalize">
              {String(s.slot).replace(/-/g, " ")}
            </span>
            <span className="truncate text-foreground/90">{s.best.name}</span>
            <span className="ml-auto shrink-0 text-muted-foreground">
              {s.best.itemLevel ?? "—"}
            </span>
          </div>
        ))}
        {(bis.slots?.length ?? 0) > 4 && (
          <p className="text-[11px] text-muted-foreground">
            +{(bis.slots?.length ?? 0) - 4} more slots…
          </p>
        )}
      </div>
    </div>
  );
}
