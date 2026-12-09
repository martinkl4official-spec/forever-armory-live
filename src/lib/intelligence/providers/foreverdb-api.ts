/**
 * ForeverDB API typed wrappers — APEX V5
 * Base: https://api.foreverdb.net/api/v1/
 * Auth: X-API-Key header
 * Rate: 60/min, 10 000/day
 */
import { foreverDbFetchJson, isForeverDbConfigured } from "./foreverdb";

const BASE = "/api/v1";

// ─── Shared meta ────────────────────────────────────────────────────────────

export interface FdbMeta {
  build: string;
  attribution?: string | undefined;
  attributionRequired?: boolean | undefined;
  client?: string | undefined;
  counts?: Record<string, number> | undefined;
}

// ─── Items ────────────────────────────────────────────────────────────────

export interface FdbItemStat {
  statId: number;
  stat: string;
  value: number;
}

export interface FdbItemEffect {
  trigger: string;
  triggerId: number;
  spellId: number;
  text: string;
}

export interface FdbItem {
  id: number;
  name: string;
  quality: string;
  qualityId: number;
  itemLevel: number;
  requiredLevel: number;
  class: string;
  subclass: string;
  inventoryType: string;
  inventoryTypeId: number;
  icon: string | null;
  url: string;
  betaEvent: boolean;
  speculation: boolean;
  armor: number | null;
  stats: FdbItemStat[];
  damage: { min: number; max: number; school: string } | null;
  speed: number | null;
  bonding: string | null;
  sellPrice: number | null;
  unique: boolean;
  effects: FdbItemEffect[];
  disenchantable: boolean;
  disenchant: null | Record<string, number | string | boolean | null>;
}

export async function fdbGetItem(
  itemId: number,
): Promise<{ ok: true; item: FdbItem; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await foreverDbFetchJson(`${BASE}/items/${itemId}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbItem; meta: FdbMeta };
  return { ok: true, item: r.data, meta: r.meta };
}

export interface FdbItemSearchResult {
  id: number;
  name: string;
  quality: string;
  qualityId: number;
  itemLevel: number;
  requiredLevel: number;
  inventoryType: string;
  icon: string | null;
  url: string;
}

export async function fdbSearchItems(
  query: string,
  limit = 20,
): Promise<{ ok: true; items: FdbItemSearchResult[]; meta: FdbMeta } | { ok: false; reason: string }> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const res = await foreverDbFetchJson(`${BASE}/items?${params}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbItemSearchResult[]; meta: FdbMeta };
  return { ok: true, items: r.data, meta: r.meta };
}

// ─── BiS ────────────────────────────────────────────────────────────────────

export interface FdbBisSpec {
  id: string;
  class: string;
  spec: string;
  url: string;
}

export interface FdbBisItem {
  itemId: number;
  name: string;
  quality: number;
  itemLevel: number;
  fromLevel: number;
  score: number;
  percentBelowBest: number;
  ease: string;
  seenInForever: boolean;
  url: string;
}

export interface FdbBisEnhancement {
  rank: number;
  id: string;
  name: string;
  kind: string;
  effect: string;
  score: number;
  percentBelowBest: number;
  hardToGet: string[];
  profession: string | null;
  skill: number | null;
  spellId: number | null;
  itemId: number | null;
  materials: Array<{ id: number; name: string; count: number }>;
}

export interface FdbBisSlot {
  slot: string;
  best: FdbBisItem;
  alternatives: FdbBisItem[];
  enhancements: FdbBisEnhancement[];
}

export interface FdbBisResponse {
  class: string;
  spec: string;
  role: string;
  mode: string;
  level: number;
  hideHardToGet: boolean;
  weapons: string;
  slots: FdbBisSlot[];
}

export async function fdbListBisSpecs(): Promise<
  { ok: true; specs: FdbBisSpec[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const res = await foreverDbFetchJson(`${BASE}/bis`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbBisSpec[]; meta: FdbMeta };
  return { ok: true, specs: r.data, meta: r.meta };
}

export async function fdbGetBis(
  specId: string,
  opts?: { mode?: "pve" | "pvp"; level?: number; easy?: boolean; side?: "a" | "h" },
): Promise<{ ok: true; bis: FdbBisResponse; meta: FdbMeta } | { ok: false; reason: string }> {
  const params = new URLSearchParams();
  if (opts?.mode) params.set("mode", opts.mode);
  if (opts?.level) params.set("level", String(opts.level));
  if (opts?.easy) params.set("easy", "1");
  if (opts?.side) params.set("side", opts.side);
  const qs = params.toString() ? `?${params}` : "";
  const res = await foreverDbFetchJson(`${BASE}/bis/${specId}${qs}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbBisResponse; meta: FdbMeta };
  return { ok: true, bis: r.data, meta: r.meta };
}

// ─── Dungeons ───────────────────────────────────────────────────────────────

export interface FdbDungeonStub {
  id: number;
  name: string;
  type: string;
  levels: string | null;
  url: string;
}

export interface FdbDungeonDrop {
  itemId: number;
  name: string;
  quality: string;
  qualityId: number;
  itemLevel: number;
  slot: string | null;
  seenInForever: boolean;
  boss: string | null;
  url: string;
}

export interface FdbDungeonDetail {
  id: number;
  name: string;
  type: string;
  levels: string | null;
  url: string;
  bosses?: Array<{
    id: number;
    name: string;
    drops: FdbDungeonDrop[];
  }> | undefined;
  drops?: FdbDungeonDrop[] | undefined;
}

export async function fdbListDungeons(opts?: {
  limit?: number;
}): Promise<
  { ok: true; dungeons: FdbDungeonStub[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ limit: String(opts?.limit ?? 50) });
  const res = await foreverDbFetchJson(`${BASE}/dungeons?${params}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbDungeonStub[]; meta: FdbMeta };
  return { ok: true, dungeons: r.data, meta: r.meta };
}

export async function fdbGetDungeon(
  id: number,
): Promise<{ ok: true; dungeon: FdbDungeonDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await foreverDbFetchJson(`${BASE}/dungeons/${id}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbDungeonDetail; meta: FdbMeta };
  return { ok: true, dungeon: r.data, meta: r.meta };
}

// ─── Classes / Talents ──────────────────────────────────────────────────────

export interface FdbClassAbility {
  id: number;
  name: string;
  rank: number;
  level: number;
  description: string | null;
  spellId: number | null;
  icon: string | null;
}

export interface FdbClassTalent {
  id: number;
  name: string;
  tier: number;
  column: number;
  maxRank: number;
  requiredLevel: number;
  tree: string;
  description: string | null;
  icon: string | null;
  prerequisite: string | null;
  rankSpellIds: number[];
}

export interface FdbClassTree {
  name: string;
  talents: FdbClassTalent[];
}

export interface FdbClassDetail {
  id: number;
  name: string;
  trees: FdbClassTree[];
  abilities: FdbClassAbility[];
}

export async function fdbGetClass(
  name: string,
): Promise<{ ok: true; classData: FdbClassDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await foreverDbFetchJson(`${BASE}/classes/${name.toLowerCase()}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbClassDetail; meta: FdbMeta };
  return { ok: true, classData: r.data, meta: r.meta };
}

// ─── Buffs & nerfs ──────────────────────────────────────────────────────────

export interface FdbBuffNerfEntry {
  build: string;
  date: string;
  class: string;
  type: string;
  name: string;
  direction: "buff" | "nerf" | "changed" | "new" | "removed";
  changes: Array<{ field: string; before: string; after: string }>;
  moreChanges: number;
  url: string;
}

export async function fdbGetBuffsNerfs(opts?: {
  className?: string;
  direction?: "buff" | "nerf" | "changed" | "new" | "removed";
  limit?: number;
}): Promise<
  { ok: true; entries: FdbBuffNerfEntry[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ limit: String(opts?.limit ?? 25) });
  if (opts?.className) params.set("class", opts.className.toLowerCase());
  if (opts?.direction) params.set("direction", opts.direction);
  const res = await foreverDbFetchJson(`${BASE}/buffs-nerfs?${params}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbBuffNerfEntry[]; meta: FdbMeta };
  return { ok: true, entries: r.data, meta: r.meta };
}

// ─── Item Sets ──────────────────────────────────────────────────────────────

export interface FdbItemSetPiece {
  itemId: number;
  name: string;
  slot: string;
  url: string;
}

export interface FdbItemSetBonus {
  pieces: number;
  description: string;
}

export interface FdbItemSetDetail {
  id: number;
  name: string;
  url: string;
  pieces: FdbItemSetPiece[];
  bonuses: FdbItemSetBonus[];
}

export async function fdbSearchItemSets(
  query: string,
): Promise<
  { ok: true; sets: Array<{ id: number; name: string; url: string }>; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ q: query, limit: "10" });
  const res = await foreverDbFetchJson(`${BASE}/itemsets?${params}`);
  if (!res.ok) return res;
  const r = res.data as {
    data: Array<{ id: number; name: string; url: string }>;
    meta: FdbMeta;
  };
  return { ok: true, sets: r.data, meta: r.meta };
}

export async function fdbGetItemSet(
  id: number,
): Promise<{ ok: true; set: FdbItemSetDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await foreverDbFetchJson(`${BASE}/itemsets/${id}`);
  if (!res.ok) return res;
  const r = res.data as { data: FdbItemSetDetail; meta: FdbMeta };
  return { ok: true, set: r.data, meta: r.meta };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Convert class name → BiS spec ID prefix, e.g. "Warrior" → "warrior" */
export function classToBisPrefix(className: string): string {
  return className.trim().toLowerCase().replace(/\s+/g, "-");
}

/** Map a hero's class+spec to a ForeverDB BiS spec ID */
export function heroToBisSpecId(
  className: string,
  spec: string | null | undefined,
): string | null {
  if (!isForeverDbConfigured()) return null;
  const cls = classToBisPrefix(className);
  if (!cls) return null;
  if (!spec) return null;
  const specSlug = spec.trim().toLowerCase().replace(/\s+/g, "-");
  return `${cls}-${specSlug}`;
}

/** Quality ID → Tailwind/Eclipse quality class */
export function qualityIdToClass(qualityId: number): string {
  switch (qualityId) {
    case 1: return "text-muted-foreground"; // Common
    case 2: return "text-green-500";       // Uncommon
    case 3: return "text-blue-400";         // Rare
    case 4: return "text-purple-400";       // Epic
    case 5: return "text-yellow-400";       // Legendary
    default: return "text-foreground";
  }
}

/** Quality ID → hex color (matches Eclipse qualityColor) */
export function qualityIdToHex(qualityId: number): string {
  switch (qualityId) {
    case 1: return "#9d9d9d";
    case 2: return "#1eff00";
    case 3: return "#0070dd";
    case 4: return "#a335ee";
    case 5: return "#ff8000";
    default: return "#ffffff";
  }
}
