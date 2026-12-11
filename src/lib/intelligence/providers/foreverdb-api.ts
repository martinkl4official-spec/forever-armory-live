/**
 * ForeverDB API typed wrappers — APEX V5
 * Base: https://api.foreverdb.net/api/v1/
 * Auth: X-API-Key header
 * Rate: 60/min, 10 000/day
 */
import { foreverDbFetchJson } from "./foreverdb";

const BASE = "/api/v1";

// ─── Shared meta ────────────────────────────────────────────────────────────

export interface FdbMeta {
  build: string;
  attribution?: string | undefined;
  attributionRequired?: boolean | undefined;
  client?: string | undefined;
  counts?: Record<string, number> | undefined;
  limit?: number;
  offset?: number;
  total?: number;
  next?: string | null;
}

export interface FdbPage {
  offset: number;
  total: number | null;
  nextOffset: number | null;
}

export function getFdbPage(meta: FdbMeta, requestedOffset: number, received: number): FdbPage {
  const offset = meta.offset ?? requestedOffset;
  const total = meta.total ?? null;
  const next = offset + (meta.limit || received);
  return {
    offset,
    total,
    nextOffset: received > 0 && (meta.next ? total == null || next < total : false) ? next : null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validPageMeta(value: unknown): value is FdbMeta {
  return (
    isRecord(value) &&
    typeof value["build"] === "string" &&
    [value["limit"], value["offset"], value["total"]].every(
      (field) =>
        field === undefined ||
        (typeof field === "number" && Number.isSafeInteger(field) && field >= 0),
    ) &&
    (value["next"] == null || typeof value["next"] === "string")
  );
}

async function loadFdb<T>(
  path: string,
  assertData: (value: unknown) => boolean,
): Promise<{ ok: true; data: T; meta: FdbMeta } | { ok: false; reason: string }> {
  const result = await foreverDbFetchJson(path);
  if (!result.ok) return result;
  const body = result.data;
  if (isRecord(body) && validPageMeta(body["meta"]) && assertData(body["data"])) {
    return { ok: true, data: body["data"] as T, meta: body["meta"] };
  }
  return { ok: false, reason: "ForeverDB returned an unexpected data format." };
}

const isNamedRecord = (value: unknown) =>
  isRecord(value) && Number.isSafeInteger(value["id"]) && typeof value["name"] === "string";

const isNamedList = (value: unknown) => Array.isArray(value) && value.every(isNamedRecord);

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

export interface FdbVisibleItem {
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
  hidden?: false;
  rewardFrom?: { questId: number; name: string; source?: string; url?: string }[];
  sources?: { key: string; label: string; licence: string; url: string }[];
}

export interface FdbHiddenItem {
  id: number;
  name: string;
  url: string;
  hidden: true;
  note?: string;
}

export type FdbItem = FdbVisibleItem | FdbHiddenItem;

export async function fdbGetItem(
  itemId: number,
): Promise<{ ok: true; item: FdbItem; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await loadFdb<
    FdbVisibleItem | (Omit<FdbHiddenItem, "name"> & { name: string | null })
  >(
    `${BASE}/items/${itemId}`,
    (value) =>
      isNamedRecord(value) ||
      (isRecord(value) && value["hidden"] === true && value["id"] === itemId),
  );
  if (!res.ok) return res;
  const item = res.data.hidden
    ? {
        ...res.data,
        name: res.data.name || `Item #${itemId}`,
        url: res.data.url || `https://foreverdb.net/item/${itemId}`,
      }
    : res.data;
  return { ok: true, item, meta: res.meta };
}

export function fdbGetCatalogStatus() {
  return loadFdb<Record<string, unknown>>(`${BASE}/meta`, isRecord);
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

export interface FdbItemFilters {
  quality?: number | undefined;
  maxLevel?: number | undefined;
}

export async function fdbSearchItems(
  query: string,
  limit = 20,
  offset = 0,
  filters?: FdbItemFilters,
): Promise<
  { ok: true; items: FdbItemSearchResult[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ q: query, limit: String(limit), offset: String(offset) });
  if (filters?.quality != null) params.set("quality", String(filters.quality));
  if (filters?.maxLevel != null) params.set("maxLevel", String(filters.maxLevel));
  const res = await loadFdb<FdbItemSearchResult[]>(`${BASE}/items?${params}`, isNamedList);
  if (!res.ok) return res;
  return { ok: true, items: res.data, meta: res.meta };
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
  const res = await loadFdb<FdbBisSpec[]>(
    `${BASE}/bis`,
    (data) =>
      Array.isArray(data) &&
      data.every(
        (entry) =>
          isRecord(entry) &&
          typeof entry["id"] === "string" &&
          typeof entry["class"] === "string" &&
          typeof entry["spec"] === "string",
      ),
  );
  if (!res.ok) return res;
  return { ok: true, specs: res.data, meta: res.meta };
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
  const res = await loadFdb<FdbBisResponse>(
    `${BASE}/bis/${encodeURIComponent(specId)}${qs}`,
    (data) =>
      isRecord(data) &&
      Array.isArray(data["slots"]) &&
      typeof data["class"] === "string" &&
      typeof data["spec"] === "string",
  );
  if (!res.ok) return res;
  return { ok: true, bis: res.data, meta: res.meta };
}

// ─── Dungeons ───────────────────────────────────────────────────────────────

export interface FdbDungeonStub {
  id: number;
  name: string;
  kind: string;
  level: number | null;
  levelRange: [number, number] | null;
  players: number | null;
  announced?: boolean;
  url: string;
}

export interface FdbDungeonDrop {
  itemId: number;
  name: string;
  quality: string;
  qualityId: number;
  itemLevel: number;
  requiredLevel?: number | null;
  classes?: string | string[] | null;
  from?: string;
  slot: string | null;
  seenInForever: boolean;
  sourceNote?: string;
  icon?: string | null;
  dropChancePercent?: number;
  dropChanceKills?: number;
}

export interface FdbDungeonDetail extends FdbDungeonStub {
  bosses: Array<{
    encounterId: number;
    name: string;
    loot?: FdbDungeonDrop[];
  }>;
  trashLoot?: FdbDungeonDrop[];
  notableLoot?: { itemId: number; name: string; why?: string[] }[];
}

export async function fdbListDungeons(opts?: {
  limit?: number;
}): Promise<
  { ok: true; dungeons: FdbDungeonStub[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ limit: String(opts?.limit ?? 50) });
  const res = await loadFdb<FdbDungeonStub[]>(`${BASE}/dungeons?${params}`, isNamedList);
  if (!res.ok) return res;
  return { ok: true, dungeons: res.data, meta: res.meta };
}

export async function fdbGetDungeon(
  id: number,
): Promise<{ ok: true; dungeon: FdbDungeonDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await loadFdb<FdbDungeonDetail>(
    `${BASE}/dungeons/${id}?loot=full`,
    (data) => isRecord(data) && isNamedRecord(data) && Array.isArray(data["bosses"]),
  );
  if (!res.ok) return res;
  return { ok: true, dungeon: res.data, meta: res.meta };
}

// ─── Classes / Talents ──────────────────────────────────────────────────────

export interface FdbClassAbility {
  name: string;
  line: string;
  learned: string;
  ranks: { rank: string; level: number | null; spellId: number }[];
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
  talentTrees: FdbClassTree[];
  abilities: FdbClassAbility[];
}

export async function fdbGetClass(
  name: string,
): Promise<{ ok: true; classData: FdbClassDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await loadFdb<FdbClassDetail>(
    `${BASE}/classes/${encodeURIComponent(name.trim().toLowerCase())}`,
    (data) => isRecord(data) && isNamedRecord(data) && Array.isArray(data["abilities"]),
  );
  if (!res.ok) return res;
  return { ok: true, classData: res.data, meta: res.meta };
}

export interface FdbSpell {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  school: string | null;
  url: string;
}

export async function fdbGetSpell(id: number) {
  return loadFdb<FdbSpell>(`${BASE}/spells/${id}`, isNamedRecord);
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
  offset?: number;
}): Promise<
  { ok: true; entries: FdbBuffNerfEntry[]; meta: FdbMeta } | { ok: false; reason: string }
> {
  const params = new URLSearchParams({
    limit: String(opts?.limit ?? 25),
    offset: String(opts?.offset ?? 0),
  });
  if (opts?.className) params.set("class", opts.className.toLowerCase());
  if (opts?.direction) params.set("direction", opts.direction);
  const res = await loadFdb<FdbBuffNerfEntry[]>(
    `${BASE}/buffs-nerfs?${params}`,
    (data) =>
      Array.isArray(data) &&
      data.every((entry) => isRecord(entry) && typeof entry["name"] === "string"),
  );
  if (!res.ok) return res;
  return { ok: true, entries: res.data, meta: res.meta };
}

// ─── Item Sets ──────────────────────────────────────────────────────────────

export interface FdbItemSetBonus {
  pieces: number;
  spellId: number;
  text: string;
}

export interface FdbItemSetDetail {
  id: number;
  name: string;
  url: string;
  items: number[];
  bonuses: FdbItemSetBonus[];
  betaEvent?: boolean;
  speculation?: boolean;
  speculationReasons?: string[];
}

export async function fdbSearchItemSets(
  query: string,
  offset = 0,
): Promise<
  | { ok: true; sets: Array<{ id: number; name: string; url: string }>; meta: FdbMeta }
  | { ok: false; reason: string }
> {
  const params = new URLSearchParams({ q: query, limit: "20", offset: String(offset) });
  const res = await loadFdb<Array<{ id: number; name: string; url: string }>>(
    `${BASE}/itemsets?${params}`,
    isNamedList,
  );
  if (!res.ok) return res;
  return { ok: true, sets: res.data, meta: res.meta };
}

export async function fdbGetItemSet(
  id: number,
): Promise<{ ok: true; set: FdbItemSetDetail; meta: FdbMeta } | { ok: false; reason: string }> {
  const res = await loadFdb<FdbItemSetDetail>(
    `${BASE}/itemsets/${id}`,
    (data) =>
      isRecord(data) &&
      isNamedRecord(data) &&
      Array.isArray(data["items"]) &&
      data["items"].every(Number.isSafeInteger) &&
      Array.isArray(data["bonuses"]),
  );
  if (!res.ok) return res;
  return { ok: true, set: res.data, meta: res.meta };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export { classToBisPrefix, heroToBisSpecId } from "../foreverdb-slots";

/** Quality ID → Tailwind/Eclipse quality class */
export function qualityIdToClass(qualityId: number): string {
  switch (qualityId) {
    case 1:
      return "text-muted-foreground"; // Common
    case 2:
      return "text-green-500"; // Uncommon
    case 3:
      return "text-blue-400"; // Rare
    case 4:
      return "text-purple-400"; // Epic
    case 5:
      return "text-yellow-400"; // Legendary
    default:
      return "text-foreground";
  }
}

/** Quality ID → hex color (matches Eclipse qualityColor) */
export function qualityIdToHex(qualityId: number): string {
  switch (qualityId) {
    case 1:
      return "#9d9d9d";
    case 2:
      return "#1eff00";
    case 3:
      return "#0070dd";
    case 4:
      return "#a335ee";
    case 5:
      return "#ff8000";
    default:
      return "#ffffff";
  }
}
