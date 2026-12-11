import { classToBisPrefix, getForeverDbSlot } from "./foreverdb-slots";
import type {
  FdbBisItem,
  FdbBisSlot,
  FdbDungeonDetail,
  FdbDungeonDrop,
  FdbDungeonStub,
} from "./providers/foreverdb-api";
import type { EquippedItem, SlotType } from "@/lib/wow-types";

export interface DungeonPickSource {
  instance: string;
  kind: string;
  boss: string;
  icon?: string | null | undefined;
  chance?: number | undefined;
  inventorySlot: string | null;
}

export function isAvailableInstance(instance: FdbDungeonStub, level: number) {
  const listedLevel = instance.level ?? instance.levelRange?.[0];
  return instance.announced === true && listedLevel != null && listedLevel <= level;
}

export function rankedDungeonItems(slot: FdbBisSlot): FdbBisItem[] {
  // ForeverDB returns a null best item in slots without recommendations.
  return [slot.best, ...slot.alternatives].filter(
    (item) => item?.itemId && Number.isFinite(item.score),
  );
}

function classCanEquip(drop: FdbDungeonDrop, className: string) {
  const classes = Array.isArray(drop.classes) ? drop.classes : drop.classes?.split(",");
  return (
    !classes?.length ||
    classes.some(
      (name) => typeof name === "string" && classToBisPrefix(name) === classToBisPrefix(className),
    )
  );
}

export function indexDungeonDrops(
  dungeons: FdbDungeonDetail[],
  rankedIds: ReadonlySet<number>,
  className: string,
  level: number,
) {
  const sources: Record<number, DungeonPickSource[]> = {};
  for (const dungeon of dungeons) {
    function add(drop: FdbDungeonDrop, boss: string) {
      if (
        !rankedIds.has(drop.itemId) ||
        !drop.seenInForever ||
        (drop.requiredLevel ?? 0) > level ||
        !classCanEquip(drop, className)
      )
        return;
      const entries = (sources[drop.itemId] ??= []);
      if (!entries.some((entry) => entry.instance === dungeon.name && entry.boss === boss)) {
        entries.push({
          instance: dungeon.name,
          kind: dungeon.kind,
          boss,
          icon: drop.icon,
          chance: drop.dropChancePercent,
          inventorySlot: drop.slot,
        });
      }
    }
    for (const boss of dungeon.bosses) {
      for (const drop of boss.loot ?? []) add(drop, boss.name);
    }
    for (const drop of dungeon.trashLoot ?? []) add(drop, drop.from ?? "Other creatures");
  }
  return sources;
}

type CurrentItem = Pick<EquippedItem, "id" | "slot" | "inventoryType">;
type PickStatus = "Higher ranked" | "Empty slot" | "Ranked option";

export function bestDungeonPicks(
  slots: FdbBisSlot[],
  sources: Record<number, DungeonPickSource[]>,
  equipped: CurrentItem[] | null,
  level: number,
) {
  const currentBySlot = new Map(equipped?.map((item) => [item.slot, item]));
  const worn = new Set(equipped?.map((item) => item.id));
  const chosen = new Set<number>();
  const twoHanded = /two.hand/i.test(currentBySlot.get("MAIN_HAND")?.inventoryType ?? "");
  const slotRanks = new Map<SlotType, FdbBisItem[]>();
  for (const slot of slots) {
    const type = getForeverDbSlot(slot.slot);
    if (type) slotRanks.set(type, rankedDungeonItems(slot));
  }
  return [...slotRanks].flatMap(([slot, ranked]) => {
    if (slot === "OFF_HAND" && twoHanded) return [];
    // Both ring/trinket positions share equipment eligibility.
    const group = slot.startsWith("FINGER_")
      ? (["FINGER_1", "FINGER_2"] as const)
      : slot.startsWith("TRINKET_")
        ? (["TRINKET_1", "TRINKET_2"] as const)
        : [slot];
    const candidates =
      group.length === 2 ? group.flatMap((type) => slotRanks.get(type) ?? []) : ranked;
    const equippedItem = currentBySlot.get(slot);
    const currentRank = candidates.find((candidate) => candidate.itemId === equippedItem?.id);
    const eligible = candidates.filter(
      (candidate) =>
        (candidate.fromLevel ?? 0) <= level &&
        !worn.has(candidate.itemId) &&
        !chosen.has(candidate.itemId) &&
        sources[candidate.itemId]?.length &&
        (!currentRank || candidate.score > currentRank.score),
    );
    const best = eligible.sort((a, b) => b.score - a.score)[0];
    if (!best) return [];
    chosen.add(best.itemId);
    const dropSources = sources[best.itemId] ?? [];
    const changesWeaponSetup =
      slot === "MAIN_HAND" &&
      dropSources.some(
        (source) => /two.hand/i.test(source.inventorySlot ?? "") && currentBySlot.has("OFF_HAND"),
      );
    const status: PickStatus =
      !equipped || changesWeaponSetup
        ? "Ranked option"
        : !equippedItem
          ? "Empty slot"
          : currentRank
            ? "Higher ranked"
            : "Ranked option";
    return [{ slot, item: best, sources: dropSources, status }];
  });
}
