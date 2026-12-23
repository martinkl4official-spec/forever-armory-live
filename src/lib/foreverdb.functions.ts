/**
 * ForeverDB server functions — APEX V5
 * All calls are server-side only. API key never reaches the client.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  indexDungeonDrops,
  isAvailableInstance,
  rankedDungeonItems,
} from "./intelligence/dungeon-picks";

import {
  fdbGetBis,
  fdbGetCatalogStatus,
  fdbGetClass,
  fdbGetDungeon,
  fdbGetItem,
  fdbGetItemSet,
  fdbGetSpell,
  fdbListBisSpecs,
  fdbListDungeons,
  fdbSearchItemSets,
  fdbSearchItems,
  fdbGetBuffsNerfs,
  getFdbPage,
  heroToBisSpecId,
  type FdbBisResponse,
  type FdbBisSlot,
  type FdbBuffNerfEntry,
  type FdbDungeonDetail,
  type FdbDungeonStub,
  type FdbItem,
  type FdbItemSearchResult,
} from "./intelligence/providers/foreverdb-api";
import { isForeverDbConfigured } from "./intelligence/providers/foreverdb";

// ─── Item lookup ─────────────────────────────────────────────────────────────

export const fdbLookupItem = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ itemId: z.number().int().positive() }).parse(data))
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured." };
    }
    const res = await fdbGetItem(data.itemId);
    if (!res.ok) return { ok: false as const, reason: res.reason };
    return { ok: true as const, item: res.item, build: res.meta.build };
  });

export const fdbCheckCatalogFn = createServerFn({ method: "GET" }).handler(async () => {
  const result = await fdbGetCatalogStatus();
  return result.ok ? { ok: true as const, build: result.meta.build } : result;
});

export const fdbSearchItemsFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        query: z.string().trim().min(1).max(100),
        limit: z.number().int().min(1).max(50).optional(),
        offset: z.number().int().min(0).max(2_000_000).optional(),
        quality: z.number().int().min(0).max(5).optional(),
        maxLevel: z.number().int().min(1).max(60).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return {
        ok: false as const,
        reason: "ForeverDB is not configured.",
        items: [] as FdbItemSearchResult[],
      };
    }
    const res = await fdbSearchItems(data.query, data.limit ?? 20, data.offset ?? 0, {
      quality: data.quality,
      maxLevel: data.maxLevel,
    });
    if (!res.ok)
      return { ok: false as const, reason: res.reason, items: [] as FdbItemSearchResult[] };
    return {
      ok: true as const,
      items: res.items,
      build: res.meta.build,
      page: getFdbPage(res.meta, data.offset ?? 0, res.items.length),
    };
  });

// ─── BiS ─────────────────────────────────────────────────────────────────────

export const fdbListBisSpecsFn = createServerFn({ method: "GET" }).handler(async () => {
  if (!isForeverDbConfigured()) {
    return { ok: false as const, reason: "ForeverDB is not configured.", specs: [] };
  }
  const res = await fdbListBisSpecs();
  if (!res.ok) return { ok: false as const, reason: res.reason, specs: [] };
  return { ok: true as const, specs: res.specs, build: res.meta.build };
});

export const fdbGetBisFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        specId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/),
        mode: z.enum(["pve", "pvp"]).optional(),
        level: z.number().int().min(1).max(60).optional(),
        easy: z.boolean().optional(),
        side: z.enum(["a", "h"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured." };
    }
    const opts: Parameters<typeof fdbGetBis>[1] = {};
    if (data.mode) opts.mode = data.mode;
    if (data.level) opts.level = data.level;
    if (data.easy) opts.easy = data.easy;
    if (data.side) opts.side = data.side;
    const res = await fdbGetBis(data.specId, opts);
    if (!res.ok) return { ok: false as const, reason: res.reason };
    return { ok: true as const, bis: res.bis, build: res.meta.build };
  });

/** Get BiS for a hero by class name + spec name */
export const fdbGetHeroBisFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        className: z.string().min(1),
        spec: z.string().optional(),
        level: z.number().int().min(1).max(60).optional(),
        mode: z.enum(["pve", "pvp"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured.", configured: false };
    }
    const specId = heroToBisSpecId(data.className, data.spec ?? null);
    if (!specId) {
      return {
        ok: false as const,
        reason: `No BiS spec for ${data.className} / ${data.spec ?? "unknown spec"}`,
        configured: true,
      };
    }
    const bisOpts: Parameters<typeof fdbGetBis>[1] = { mode: data.mode ?? "pve" };
    if (data.level) bisOpts.level = data.level;
    const res = await fdbGetBis(specId, bisOpts);
    if (!res.ok) return { ok: false as const, reason: res.reason, configured: true };
    return { ok: true as const, bis: res.bis, specId, build: res.meta.build, configured: true };
  });

// ─── Dungeons ────────────────────────────────────────────────────────────────

export const fdbListDungeonsFn = createServerFn({ method: "GET" }).handler(async () => {
  if (!isForeverDbConfigured()) {
    return {
      ok: false as const,
      reason: "ForeverDB is not configured.",
      dungeons: [] as FdbDungeonStub[],
    };
  }
  const res = await fdbListDungeons({ limit: 100 });
  if (!res.ok) return { ok: false as const, reason: res.reason, dungeons: [] as FdbDungeonStub[] };
  return { ok: true as const, dungeons: res.dungeons, build: res.meta.build };
});

export const fdbGetDungeonFn = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ dungeonId: z.number().int().positive() }).parse(data))
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured." };
    }
    const res = await fdbGetDungeon(data.dungeonId);
    if (!res.ok) return { ok: false as const, reason: res.reason };
    return { ok: true as const, dungeon: res.dungeon, build: res.meta.build };
  });

export const fdbGetDungeonPicksFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        specId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/),
        level: z.number().int().min(1).max(60),
        side: z.enum(["a", "h"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const [ranks, instances] = await Promise.all([
      fdbGetBis(data.specId, {
        mode: "pve",
        level: data.level,
        ...(data.side ? { side: data.side } : {}),
      }),
      fdbListDungeons({ limit: 100 }),
    ]);
    if (!ranks.ok) return ranks;
    if (!instances.ok) return instances;
    const rankedIds = new Set(
      ranks.bis.slots.flatMap((slot) =>
        rankedDungeonItems(slot)
          .filter((item) => item.fromLevel <= data.level)
          .map((item) => item.itemId),
      ),
    );
    const eligible = instances.dungeons.filter((instance) =>
      isAvailableInstance(instance, data.level),
    );
    const checked: FdbDungeonDetail[] = [];
    let unavailable = 0;
    let truncated = false;
    const batchSize = 5;
    const deadline = Date.now() + 20_000;
    for (let offset = 0; offset < eligible.length; offset += batchSize) {
      if (Date.now() >= deadline) {
        truncated = true;
        unavailable += eligible.length - offset;
        break;
      }
      const batch = await Promise.all(
        eligible.slice(offset, offset + batchSize).map((instance) => fdbGetDungeon(instance.id)),
      );
      for (const result of batch) {
        if (result.ok) checked.push(result.dungeon);
        else unavailable++;
      }
    }
    return {
      ok: true as const,
      slots: ranks.bis.slots,
      sources: indexDungeonDrops(checked, rankedIds, ranks.bis.class, data.level),
      unavailable,
      checked: checked.length,
      truncated,
    };
  });

// ─── Classes & buffs/nerfs ───────────────────────────────────────────────────

export const fdbGetClassFn = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ className: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured." };
    }
    const res = await fdbGetClass(data.className);
    if (!res.ok) return { ok: false as const, reason: res.reason };
    return { ok: true as const, classData: res.classData, build: res.meta.build };
  });

export const fdbGetBuffsNerfsFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        className: z.string().optional(),
        direction: z.enum(["buff", "nerf", "changed", "new", "removed"]).optional(),
        limit: z.number().int().min(1).max(100).optional(),
        offset: z.number().int().min(0).max(20_000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return {
        ok: false as const,
        reason: "ForeverDB is not configured.",
        entries: [] as FdbBuffNerfEntry[],
      };
    }
    const buffOpts: Parameters<typeof fdbGetBuffsNerfs>[0] = {
      limit: data.limit ?? 20,
      offset: data.offset ?? 0,
    };
    if (data.className) buffOpts.className = data.className;
    if (data.direction) buffOpts.direction = data.direction;
    const res = await fdbGetBuffsNerfs(buffOpts);
    if (!res.ok)
      return { ok: false as const, reason: res.reason, entries: [] as FdbBuffNerfEntry[] };
    return {
      ok: true as const,
      entries: res.entries,
      build: res.meta.build,
      page: getFdbPage(res.meta, data.offset ?? 0, res.entries.length),
    };
  });

// ─── Item sets ───────────────────────────────────────────────────────────────

export const fdbSearchItemSetsFn = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z
      .object({
        query: z.string().trim().min(1).max(100),
        offset: z.number().int().min(0).max(20_000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured.", sets: [] };
    }
    const res = await fdbSearchItemSets(data.query, data.offset ?? 0);
    if (!res.ok) return { ok: false as const, reason: res.reason, sets: [] };
    return {
      ok: true as const,
      sets: res.sets,
      build: res.meta.build,
      page: getFdbPage(res.meta, data.offset ?? 0, res.sets.length),
    };
  });

export const fdbGetSpellFn = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ spellId: z.number().int().positive() }).parse(data))
  .handler(async ({ data }) => {
    const result = await fdbGetSpell(data.spellId);
    return result.ok ? { ok: true as const, spell: result.data } : result;
  });

export const fdbGetItemSetFn = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ setId: z.number().int().positive() }).parse(data))
  .handler(async ({ data }) => {
    if (!isForeverDbConfigured()) {
      return { ok: false as const, reason: "ForeverDB is not configured." };
    }
    const res = await fdbGetItemSet(data.setId);
    if (!res.ok) return { ok: false as const, reason: res.reason };
    return { ok: true as const, set: res.set, build: res.meta.build };
  });

// ─── Re-exports for convenience ──────────────────────────────────────────────

export type {
  FdbBisResponse,
  FdbBisSlot,
  FdbBuffNerfEntry,
  FdbDungeonDetail,
  FdbDungeonStub,
  FdbItem,
  FdbItemSearchResult,
};
