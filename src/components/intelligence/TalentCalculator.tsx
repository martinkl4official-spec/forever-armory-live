import { useMemo, useState } from "react";

import {
  canInvest,
  removeRankCascading,
  totalPointsSpent,
  tryAddRank,
  validateTalentAllocation,
} from "@/lib/intelligence/talent-rules";
import type { TalentAllocation, TalentClassData, TalentNodeDef } from "@/lib/intelligence/types";
import { talentPointsForLevel, zamIconUrl } from "@/lib/intelligence/types";
import { cn } from "@/lib/utils";

export function TalentCalculator({
  data,
  level,
  allocation,
  onChange,
  readOnly,
}: {
  data: TalentClassData;
  level: number;
  allocation: TalentAllocation;
  onChange: (next: TalentAllocation) => void;
  readOnly?: boolean;
}) {
  const [activeTree, setActiveTree] = useState(0);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const available = talentPointsForLevel(level);
  const spent = totalPointsSpent(allocation);
  const validation = useMemo(
    () => validateTalentAllocation(data, allocation, level),
    [data, allocation, level],
  );
  const focus = focusKey
    ? data.trees.flatMap((t) => t.talents).find((t) => t.key === focusKey)
    : null;

  const tree = data.trees[activeTree];

  function add(node: TalentNodeDef) {
    if (readOnly) return;
    const next = tryAddRank(data, allocation, node.key, level);
    if (next) onChange(next);
  }

  function remove(node: TalentNodeDef) {
    if (readOnly) return;
    onChange(removeRankCascading(data, allocation, node.key, level));
  }

  return (
    <div className="intel-talent space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
            {data.className} talents
          </p>
          <p className="mt-1 font-display text-2xl text-foreground">Talent Calculator</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {spent} / {available} points · level {level}
            {!validation.ok && (
              <span className="ml-2 text-destructive">Invalid allocation</span>
            )}
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            className="pressable rounded-lg border border-border/70 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            onClick={() => onChange({})}
          >
            Reset all
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {data.trees.map((t, idx) => {
          const treeSpent = t.talents.reduce((s, n) => s + (allocation[n.key] ?? 0), 0);
          return (
            <button
              key={t.name}
              type="button"
              onClick={() => setActiveTree(idx)}
              className={cn(
                "pressable rounded-lg px-3 py-2 text-sm font-semibold",
                idx === activeTree
                  ? "bg-gold text-primary-foreground"
                  : "border border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {t.name}
              <span className="ml-2 opacity-80">{treeSpent}</span>
            </button>
          );
        })}
      </div>

      {tree && (
        <div className="intel-talent-board overflow-x-auto rounded-2xl border border-border/50 bg-background/40 p-3 sm:p-4">
          <div
            className="relative mx-auto grid min-w-[280px] gap-2"
            style={{
              gridTemplateColumns: "repeat(4, minmax(3.25rem, 1fr))",
              maxWidth: "28rem",
            }}
          >
            {Array.from({ length: 7 * 4 }, (_, i) => {
              const row = Math.floor(i / 4) + 1;
              const col = (i % 4) + 1;
              const node = tree.talents.find((t) => t.row === row && t.col === col);
              if (!node) return <div key={`empty-${row}-${col}`} className="aspect-square" />;
              const ranks = allocation[node.key] ?? 0;
              const investable = !readOnly && canInvest(data, allocation, node.key, level);
              const locked = ranks === 0 && !investable;
              return (
                <button
                  key={node.key}
                  type="button"
                  title={node.name}
                  disabled={readOnly && ranks === 0}
                  onClick={() => {
                    setFocusKey(node.key);
                    if (!readOnly) add(node);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setFocusKey(node.key);
                    remove(node);
                  }}
                  className={cn(
                    "intel-talent-node pressable relative aspect-square overflow-hidden rounded-xl border transition",
                    ranks > 0
                      ? "border-gold/80 shadow-[0_0_18px_-8px_var(--primary)]"
                      : locked
                        ? "border-border/40 opacity-45"
                        : "border-border/70 hover:border-gold/50",
                  )}
                >
                  {node.icon ? (
                    <img
                      src={zamIconUrl(node.icon, "medium")}
                      alt=""
                      className="size-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center bg-card text-[10px]">
                      {node.name.slice(0, 3)}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 bg-black/70 text-center text-[10px] font-bold text-gold">
                    {ranks}/{node.max}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            Tap to invest · long-press / right-click to remove
          </p>
        </div>
      )}

      {focus && (
        <div className="panel-ascended rounded-2xl p-4">
          <p className="text-sm font-semibold text-gold">{focus.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {focus.treeName} · row {focus.row}
            {focus.req ? ` · requires ${focus.req}` : ""}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-foreground/90">
            {focus.desc[Math.max(0, (allocation[focus.key] ?? 1) - 1)] ?? focus.desc[0]}
          </p>
          {!readOnly && (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="pressable rounded-lg bg-gold px-3 py-2 text-xs font-bold text-primary-foreground"
                onClick={() => add(focus)}
              >
                + Rank
              </button>
              <button
                type="button"
                className="pressable rounded-lg border border-border/70 px-3 py-2 text-xs font-semibold"
                onClick={() => remove(focus)}
              >
                − Rank
              </button>
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {data.provenance.attributionHtml ? (
          <span dangerouslySetInnerHTML={{ __html: data.provenance.attributionHtml }} />
        ) : (
          data.provenance.license
        )}
      </p>
    </div>
  );
}
