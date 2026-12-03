import { memo, useMemo, useState, type CSSProperties } from "react";
import { Lock, Minus, Plus, RotateCcw } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { canInvest, removeRankCascading, tryAddRank } from "@/lib/intelligence/talent-rules";
import type { TalentAllocation, TalentClassData, TalentNodeDef, TalentTreeDef } from "@/lib/intelligence/types";
import { talentPointsForLevel, zamIconUrl } from "@/lib/intelligence/types";
import { cn } from "@/lib/utils";

import { useMediaQuery } from "./intel-utils";

/**
 * Design units for the grid + prerequisite SVG overlay.
 * CSS `--intel-node/--intel-gap` on each grid must match these exactly.
 * zamimg `large` originals are 56px — keep CSS node ≤56 so we never upscale.
 */
const NODE = 48;
const GAP = 16;
const PITCH = NODE + GAP;
const COLS = 4;

type NodeState = "locked" | "available" | "partial" | "maxed";

interface TreeCtx {
  data: TalentClassData;
  allocation: TalentAllocation;
  level: number;
  readOnly: boolean;
  compare: TalentAllocation | null;
  selectedKey: string | null;
}

function nodeState(ctx: TreeCtx, node: TalentNodeDef): NodeState {
  const ranks = ctx.allocation[node.key] ?? 0;
  if (ranks >= node.max) return "maxed";
  if (ranks > 0) return "partial";
  return canInvest(ctx.data, ctx.allocation, node.key, ctx.level) ? "available" : "locked";
}

function treePoints(tree: TalentTreeDef, alloc: TalentAllocation): number {
  return tree.talents.reduce((s, n) => s + (alloc[n.key] ?? 0), 0);
}

export function TalentCalculator({
  data,
  level,
  allocation,
  onChange,
  readOnly = false,
  compare = null,
  compareLabel,
}: {
  data: TalentClassData;
  level: number;
  allocation: TalentAllocation;
  onChange: (next: TalentAllocation) => void;
  readOnly?: boolean;
  /** Overlay a second allocation (e.g. live hero talents); differing nodes get a marker. */
  compare?: TalentAllocation | null;
  compareLabel?: string;
}) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const [activeTree, setActiveTree] = useState(() => {
    const dist = data.trees.map((t) => treePoints(t, allocation));
    const max = Math.max(...dist, 0);
    return max > 0 ? dist.indexOf(max) : 0;
  });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const available = talentPointsForLevel(level);
  const spent = useMemo(() => data.trees.reduce((s, t) => s + treePoints(t, allocation), 0), [data, allocation]);
  const nodesByKey = useMemo(() => {
    const m = new Map<string, TalentNodeDef>();
    for (const t of data.trees) for (const n of t.talents) m.set(n.key, n);
    return m;
  }, [data]);

  const ctx: TreeCtx = { data, allocation, level, readOnly, compare, selectedKey };
  const detailKey = (fine && hoverKey) || selectedKey;
  const detail = detailKey ? (nodesByKey.get(detailKey) ?? null) : null;

  function add(node: TalentNodeDef) {
    if (readOnly) return;
    const next = tryAddRank(data, allocation, node.key, level);
    if (next) onChange(next);
  }
  function remove(node: TalentNodeDef) {
    if (readOnly) return;
    onChange(removeRankCascading(data, allocation, node.key, level));
  }
  function resetTree(idx: number) {
    if (readOnly) return;
    const tree = data.trees[idx];
    if (!tree) return;
    const keys = new Set(tree.talents.map((t) => t.key));
    onChange(Object.fromEntries(Object.entries(allocation).filter(([k]) => !keys.has(k))));
  }

  function onNodeActivate(node: TalentNodeDef, e: React.MouseEvent) {
    setSelectedKey(node.key);
    if (!fine) {
      setSheetOpen(true);
      return;
    }
    if (e.shiftKey) remove(node);
    else add(node);
  }

  function onNodeContext(node: TalentNodeDef, e: React.MouseEvent) {
    e.preventDefault();
    setSelectedKey(node.key);
    remove(node);
  }

  const trees = wide ? data.trees.map((t, i) => [t, i] as const) : [[data.trees[activeTree]!, activeTree] as const];

  return (
    <div className="intel-calc">
      <div className="intel-calc-bar">
        <div className="intel-calc-points" aria-live="polite">
          <span className="intel-calc-points-num">{available - spent}</span>
          <span className="intel-calc-points-label">
            points left
            <span className="intel-calc-points-sub">
              {spent}/{available} · level {level}
            </span>
          </span>
        </div>
        <div className="intel-calc-dist" aria-label="Points per tree">
          {data.trees.map((t, i) => (
            <span key={t.name} className={cn(!wide && i === activeTree && "is-active")}>
              {treePoints(t, allocation)}
            </span>
          ))}
        </div>
        {!readOnly && spent > 0 && (
          <button type="button" className="intel-icon-btn" onClick={() => onChange({})} aria-label="Reset all trees">
            <RotateCcw className="size-4" aria-hidden />
          </button>
        )}
      </div>

      {!wide && (
        <div className="intel-tree-switch" role="tablist" aria-label="Talent trees">
          {data.trees.map((t, i) => (
            <button
              key={t.name}
              type="button"
              role="tab"
              aria-selected={i === activeTree}
              onClick={() => setActiveTree(i)}
              className={cn("intel-tree-switch-btn pressable", i === activeTree && "is-active")}
            >
              {t.icon && <img src={zamIconUrl(t.icon)} alt="" width={22} height={22} draggable={false} />}
              <span className="truncate">{t.name}</span>
              <span className="intel-tree-switch-pts">{treePoints(t, allocation)}</span>
            </button>
          ))}
        </div>
      )}

      <div className={cn("intel-calc-body", wide && "is-wide")}>
        <div className={cn("intel-trees", wide && "is-wide")}>
          {trees.map(([tree, idx]) => (
            <TalentTreePanel
              key={tree.name}
              tree={tree}
              treeIndex={idx}
              ctx={ctx}
              onActivate={onNodeActivate}
              onContext={onNodeContext}
              onHover={fine ? setHoverKey : undefined}
              onReset={readOnly ? undefined : () => resetTree(idx)}
            />
          ))}
        </div>

        {wide && (
          <aside className="intel-calc-detail intel-panel" aria-live="polite">
            {detail ? (
              <TalentDetail
                node={detail}
                ctx={ctx}
                nodesByKey={nodesByKey}
                compareLabel={compareLabel}
                onAdd={() => add(detail)}
                onRemove={() => remove(detail)}
              />
            ) : (
              <div className="intel-calc-detail-empty">
                <p className="intel-kicker">{data.className}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Hover a talent to read it. Click to learn a rank; right-click or shift-click to unlearn.
                </p>
              </div>
            )}
          </aside>
        )}
      </div>

      {!wide && (
        <Dialog open={sheetOpen && Boolean(detail)} onOpenChange={setSheetOpen}>
          <DialogContent variant="sheet" className="intel-sheet">
            {detail && (
              <TalentDetail
                node={detail}
                ctx={ctx}
                nodesByKey={nodesByKey}
                compareLabel={compareLabel}
                onAdd={() => add(detail)}
                onRemove={() => remove(detail)}
                inSheet
              />
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

const TalentTreePanel = memo(function TalentTreePanel({
  tree,
  treeIndex,
  ctx,
  onActivate,
  onContext,
  onHover,
  onReset,
}: {
  tree: TalentTreeDef;
  treeIndex: number;
  ctx: TreeCtx;
  onActivate: (node: TalentNodeDef, e: React.MouseEvent) => void;
  onContext: (node: TalentNodeDef, e: React.MouseEvent) => void;
  onHover: ((key: string | null) => void) | undefined;
  onReset: (() => void) | undefined;
}) {
  const rows = Math.max(...tree.talents.map((t) => t.row), 1);
  const width = COLS * NODE + (COLS - 1) * GAP;
  const height = rows * NODE + (rows - 1) * GAP;
  const byName = new Map(tree.talents.map((t) => [t.name.toLowerCase(), t]));
  const points = treePoints(tree, ctx.allocation);

  const links = tree.talents
    .filter((t) => t.req && byName.has(t.req.toLowerCase()))
    .map((t) => {
      const from = byName.get(t.req!.toLowerCase())!;
      const met = (ctx.allocation[from.key] ?? 0) >= from.max;
      return { id: `${from.key}>${t.key}`, d: linkPath(from, t), met };
    });

  return (
    <section
      className="intel-tree"
      aria-label={`${tree.name} tree, ${points} points`}
      data-tree={treeIndex}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
    >
      {tree.icon && (
        <img className="intel-tree-wash" src={zamIconUrl(tree.icon)} alt="" aria-hidden draggable={false} />
      )}
      <header className="intel-tree-head">
        {tree.icon && (
          <img src={zamIconUrl(tree.icon)} alt="" width={28} height={28} className="intel-tree-crest" draggable={false} />
        )}
        <span className="intel-tree-name">{tree.name}</span>
        <span className="intel-tree-pts">{points}</span>
        {onReset && points > 0 && (
          <button type="button" className="intel-icon-btn is-sm" onClick={onReset} aria-label={`Reset ${tree.name}`}>
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
        )}
      </header>

      <div className="intel-grid-wrap">
        <div
          className="intel-grid"
          style={
            {
              "--rows": rows,
              "--intel-node": `${NODE}px`,
              "--intel-gap": `${GAP}px`,
            } as CSSProperties
          }
        >
          <svg
            className="intel-links"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden
          >
            <defs>
              <marker id={`ah-${treeIndex}-on`} viewBox="0 0 8 8" refX="4" refY="4" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
                <path d="M0 0 L8 4 L0 8 z" className="intel-link-head is-met" />
              </marker>
              <marker id={`ah-${treeIndex}-off`} viewBox="0 0 8 8" refX="4" refY="4" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
                <path d="M0 0 L8 4 L0 8 z" className="intel-link-head" />
              </marker>
            </defs>
            {links.map((l) => (
              <path
                key={l.id}
                d={l.d}
                className={cn("intel-link", l.met && "is-met")}
                markerEnd={`url(#ah-${treeIndex}-${l.met ? "on" : "off"})`}
              />
            ))}
          </svg>

          {tree.talents.map((node) => (
            <TalentNodeButton
              key={node.key}
              node={node}
              ctx={ctx}
              onActivate={onActivate}
              onContext={onContext}
              onHover={onHover}
            />
          ))}
        </div>
      </div>
    </section>
  );
});

function linkPath(from: TalentNodeDef, to: TalentNodeDef): string {
  const cx = (c: number) => (c - 1) * PITCH + NODE / 2;
  const cy = (r: number) => (r - 1) * PITCH + NODE / 2;
  const half = NODE / 2;
  const tip = 5;
  if (from.col === to.col) {
    return `M${cx(from.col)} ${cy(from.row) + half} V${cy(to.row) - half - tip}`;
  }
  if (from.row === to.row) {
    const dir = Math.sign(to.col - from.col);
    return `M${cx(from.col) + dir * half} ${cy(from.row)} H${cx(to.col) - dir * (half + tip)}`;
  }
  const dir = Math.sign(to.col - from.col);
  return `M${cx(from.col) + dir * half} ${cy(from.row)} H${cx(to.col)} V${cy(to.row) - half - tip}`;
}

const TalentNodeButton = memo(function TalentNodeButton({
  node,
  ctx,
  onActivate,
  onContext,
  onHover,
}: {
  node: TalentNodeDef;
  ctx: TreeCtx;
  onActivate: (node: TalentNodeDef, e: React.MouseEvent) => void;
  onContext: (node: TalentNodeDef, e: React.MouseEvent) => void;
  onHover: ((key: string | null) => void) | undefined;
}) {
  const ranks = ctx.allocation[node.key] ?? 0;
  const state = nodeState(ctx, node);
  const compareRanks = ctx.compare ? (ctx.compare[node.key] ?? 0) : null;
  const differs = compareRanks !== null && compareRanks !== ranks;
  const [broken, setBroken] = useState(false);

  return (
    <button
      type="button"
      className="intel-node"
      data-state={state}
      data-selected={ctx.selectedKey === node.key || undefined}
      data-differs={differs || undefined}
      style={{ gridRow: node.row, gridColumn: node.col }}
      aria-label={`${node.name}, rank ${ranks} of ${node.max}${state === "locked" ? ", locked" : ""}`}
      onClick={(e) => onActivate(node, e)}
      onContextMenu={(e) => onContext(node, e)}
      onMouseEnter={onHover ? () => onHover(node.key) : undefined}
      onFocus={onHover ? () => onHover(node.key) : undefined}
    >
      <span className="intel-node-frame">
        {node.icon && !broken ? (
          <img
            src={zamIconUrl(node.icon, "large")}
            alt=""
            width={NODE}
            height={NODE}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="intel-node-fallback">{node.name.slice(0, 2)}</span>
        )}
      </span>
      <span key={ranks} className="intel-rank">
        {ranks}/{node.max}
      </span>
      {differs && (
        <span className="intel-node-cmp" aria-hidden>
          {compareRanks}
        </span>
      )}
    </button>
  );
});

function TalentDetail({
  node,
  ctx,
  nodesByKey,
  compareLabel,
  onAdd,
  onRemove,
  inSheet,
}: {
  node: TalentNodeDef;
  ctx: TreeCtx;
  nodesByKey: Map<string, TalentNodeDef>;
  compareLabel: string | undefined;
  onAdd: () => void;
  onRemove: () => void;
  inSheet?: boolean;
}) {
  const ranks = ctx.allocation[node.key] ?? 0;
  const state = nodeState(ctx, node);
  const tree = ctx.data.trees[node.treeIndex];
  const tierNeed = (node.row - 1) * 5;
  const tierHave = tree
    ? tree.talents.filter((t) => t.row < node.row).reduce((s, t) => s + (ctx.allocation[t.key] ?? 0), 0)
    : 0;
  const reqNode = node.req
    ? [...nodesByKey.values()].find(
        (n) => n.treeIndex === node.treeIndex && n.name.toLowerCase() === node.req!.toLowerCase(),
      )
    : undefined;
  const reqHave = reqNode ? (ctx.allocation[reqNode.key] ?? 0) : 0;
  const current = ranks > 0 ? node.desc[ranks - 1] : undefined;
  const next = ranks < node.max ? node.desc[ranks] : undefined;
  const canAdd = !ctx.readOnly && canInvest(ctx.data, ctx.allocation, node.key, ctx.level);
  const compareRanks = ctx.compare ? (ctx.compare[node.key] ?? 0) : null;
  const Title = inSheet ? DialogTitle : "h3";
  const Desc = inSheet ? DialogDescription : "p";

  return (
    <div className="intel-talent-detail" data-state={state}>
      <div className="flex items-start gap-3 pr-10">
        <span className="intel-node-frame is-static" data-state={state}>
          {node.icon ? (
            <img src={zamIconUrl(node.icon, "large")} alt="" width={48} height={48} draggable={false} />
          ) : null}
        </span>
        <div className="min-w-0">
          <Title className="intel-detail-name">{node.name}</Title>
          <Desc className="intel-detail-meta">
            Rank {ranks}/{node.max}
            <span aria-hidden> · </span>
            {node.treeName}
          </Desc>
        </div>
      </div>

      {(tierNeed > 0 || reqNode) && (
        <ul className="intel-reqs">
          {tierNeed > 0 && (
            <li data-met={tierHave >= tierNeed || undefined}>
              {tierHave >= tierNeed ? null : <Lock className="size-3" aria-hidden />}
              Requires {tierNeed} points in {node.treeName}
              <span className="intel-reqs-count">
                {Math.min(tierHave, tierNeed)}/{tierNeed}
              </span>
            </li>
          )}
          {reqNode && (
            <li data-met={reqHave >= reqNode.max || undefined}>
              {reqHave >= reqNode.max ? null : <Lock className="size-3" aria-hidden />}
              Requires {reqNode.name}
              <span className="intel-reqs-count">
                {reqHave}/{reqNode.max}
              </span>
            </li>
          )}
        </ul>
      )}

      {current && (
        <div className="intel-rank-text">
          <p className="intel-kicker">Current rank</p>
          <p>{current}</p>
        </div>
      )}
      {next && (
        <div className="intel-rank-text is-next">
          <p className="intel-kicker">{ranks === 0 ? "First rank" : "Next rank"}</p>
          <p>{next}</p>
        </div>
      )}
      {!current && !next && node.desc[0] && (
        <div className="intel-rank-text">
          <p>{node.desc[0]}</p>
        </div>
      )}

      {compareRanks !== null && compareRanks !== ranks && (
        <p className="intel-cmp-note">
          {compareLabel ?? "Compared build"}: rank {compareRanks}/{node.max}
        </p>
      )}

      {!ctx.readOnly && (
        <div className="intel-detail-actions">
          <button
            type="button"
            className="intel-step pressable"
            onClick={onRemove}
            disabled={ranks === 0}
            aria-label={`Remove a rank from ${node.name}`}
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="intel-step-value">
            {ranks}
            <span>/{node.max}</span>
          </span>
          <button
            type="button"
            className="intel-step is-add pressable"
            onClick={onAdd}
            disabled={!canAdd}
            aria-label={`Add a rank to ${node.name}`}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
