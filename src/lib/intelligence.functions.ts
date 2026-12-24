import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { resolveCharacterLookup } from "./character-lookup.server";
import {
  HERO_SELECT,
  HERO_SELECT_WITHOUT_GENDER,
  isMissingGenderColumn,
} from "./hero-gender";
import { toHero } from "./heroes.functions";
import { foreverDbStatus } from "./intelligence/providers/foreverdb";
import { fetchForeverSpecializations } from "./intelligence/providers/blizzard-talents";
import { getIntelligenceProviderReport } from "./intelligence/providers/registry";
import {
  listTalentsForeverClasses,
  loadTalentsForeverClass,
  talentsForeverAttribution,
} from "./intelligence/providers/talents-forever";
import {
  normalizeAllocation,
  totalPointsSpent,
  validateTalentAllocation,
} from "./intelligence/talent-rules";
import {
  classNameToSlug,
  type ForeverClassSlug,
  type IntelActivity,
  type TalentAllocation,
  type TalentClassData,
} from "./intelligence/types";
import { getAuthUser, getSupabaseServerClient, isSupabaseConfigured } from "./supabase.server";
import type { Character, EquippedItem } from "./wow-types";

const activitySchema = z.enum(["leveling", "pve", "pvp", "custom"]);
const classSlugSchema = z.enum([
  "warrior",
  "paladin",
  "hunter",
  "rogue",
  "priest",
  "shaman",
  "mage",
  "warlock",
  "druid",
]);

const STORAGE_MISSING = "Intelligence storage is not enabled on this server yet.";

/** Missing `intel_*` tables (migration not applied) surface as a friendly state, not raw SQL. */
function storageMessage(error: { code?: string; message: string }): string {
  if (error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache/i.test(error.message)) {
    return STORAGE_MISSING;
  }
  return error.message;
}

function newShareToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fingerprintItems(items: EquippedItem[]): string {
  const parts = items
    .map((i) => `${i.slot}:${i.id}`)
    .sort()
    .join("|");
  return parts || "empty";
}

export const getIntelProviders = createServerFn({ method: "GET" }).handler(async () => {
  return {
    providers: getIntelligenceProviderReport(),
    foreverDb: foreverDbStatus(),
    talentsAttribution: talentsForeverAttribution(),
  };
});

export const getTalentClassCatalog = createServerFn({ method: "GET" }).handler(async () => {
  return {
    classes: listTalentsForeverClasses(),
    attribution: talentsForeverAttribution(),
  };
});

export const getTalentClassData = createServerFn({ method: "GET" })
  .validator((input: { classSlug: ForeverClassSlug }) => input)
  .handler(async ({ data }): Promise<TalentClassData> => {
    const slug = classSlugSchema.parse(data.classSlug);
    return loadTalentsForeverClass(slug);
  });

export const validateTalentBuild = createServerFn({ method: "POST" })
  .validator(
    (input: { classSlug: ForeverClassSlug; level: number; allocation: TalentAllocation }) => input,
  )
  .handler(async ({ data }) => {
    const slug = classSlugSchema.parse(data.classSlug);
    const level = z.number().int().min(1).max(60).parse(data.level);
    const tree = loadTalentsForeverClass(slug);
    return validateTalentAllocation(tree, data.allocation ?? {}, level);
  });

export type TalentBuildDto = {
  id: string;
  name: string;
  description: string | null;
  notes: string | null;
  activity: IntelActivity;
  classSlug: string;
  levelCap: number;
  allocation: TalentAllocation;
  pointsSpent: number;
  heroId: string | null;
  shareEnabled: boolean;
  shareToken: string | null;
  updatedAt: string;
};

function mapTalentBuild(row: Record<string, unknown>): TalentBuildDto {
  return {
    id: String(row["id"]),
    name: String(row["name"]),
    description: (row["description"] as string | null) ?? null,
    notes: (row["notes"] as string | null) ?? null,
    activity: row["activity"] as IntelActivity,
    classSlug: String(row["class_slug"]),
    levelCap: Number(row["level_cap"]),
    allocation: (row["allocation"] as TalentAllocation) ?? {},
    pointsSpent: Number(row["points_spent"]),
    heroId: (row["hero_id"] as string | null) ?? null,
    shareEnabled: Boolean(row["share_enabled"]),
    shareToken: (row["share_token"] as string | null) ?? null,
    updatedAt: String(row["updated_at"]),
  };
}

export const listMyTalentBuilds = createServerFn({ method: "GET" }).handler(async () => {
  if (!isSupabaseConfigured()) return { ok: false as const, builds: [] as TalentBuildDto[], message: "Accounts unavailable." };
  const supabase = getSupabaseServerClient();
  const user = await getAuthUser(supabase);
  if (!user) return { ok: false as const, builds: [], message: "Sign in required." };
  const { data, error } = await supabase
    .from("intel_talent_builds")
    .select(
      "id, name, description, notes, activity, class_slug, level_cap, allocation, points_spent, hero_id, share_enabled, share_token, updated_at",
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) return { ok: false as const, builds: [], message: storageMessage(error) };
  return { ok: true as const, builds: (data ?? []).map((r) => mapTalentBuild(r)) };
});

const saveTalentSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(4000).optional(),
  activity: activitySchema.default("custom"),
  classSlug: classSlugSchema,
  levelCap: z.number().int().min(1).max(60).default(60),
  allocation: z.record(z.string(), z.number()),
  heroId: z.string().uuid().nullable().optional(),
});

export const saveTalentBuild = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof saveTalentSchema>) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Accounts unavailable." };
    const parsed = saveTalentSchema.safeParse(data);
    if (!parsed.success) return { ok: false as const, message: "Invalid build payload." };

    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };

    const tree = loadTalentsForeverClass(parsed.data.classSlug);
    const allocation = normalizeAllocation(tree, parsed.data.allocation);
    const validation = validateTalentAllocation(tree, allocation, parsed.data.levelCap);
    if (!validation.ok) {
      return {
        ok: false as const,
        message: validation.issues[0]?.message ?? "Invalid talent allocation.",
        issues: validation.issues,
      };
    }

    const payload = {
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      notes: parsed.data.notes ?? null,
      activity: parsed.data.activity,
      class_slug: parsed.data.classSlug,
      level_cap: parsed.data.levelCap,
      allocation,
      points_spent: totalPointsSpent(allocation),
      hero_id: parsed.data.heroId ?? null,
      data_source: "talentsforever",
      data_license: "CC BY 4.0",
      game_build: tree.generated ?? null,
    };

    if (parsed.data.id) {
      const { data: row, error } = await supabase
        .from("intel_talent_builds")
        .update(payload)
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .select(
          "id, name, description, notes, activity, class_slug, level_cap, allocation, points_spent, hero_id, share_enabled, share_token, updated_at",
        )
        .maybeSingle();
      if (error || !row) return { ok: false as const, message: error ? storageMessage(error) : "Update failed." };
      return { ok: true as const, build: mapTalentBuild(row) };
    }

    const { data: row, error } = await supabase
      .from("intel_talent_builds")
      .insert(payload)
      .select(
        "id, name, description, notes, activity, class_slug, level_cap, allocation, points_spent, hero_id, share_enabled, share_token, updated_at",
      )
      .maybeSingle();
    if (error || !row) return { ok: false as const, message: error ? storageMessage(error) : "Save failed." };
    return { ok: true as const, build: mapTalentBuild(row) };
  });

export const deleteTalentBuild = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Accounts unavailable." };
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };
    const { error } = await supabase
      .from("intel_talent_builds")
      .delete()
      .eq("id", data.id)
      .eq("user_id", user.id);
    if (error) return { ok: false as const, message: storageMessage(error) };
    return { ok: true as const };
  });

export const setTalentBuildShare = createServerFn({ method: "POST" })
  .validator((input: { id: string; enabled: boolean }) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Accounts unavailable." };
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };
    const patch = data.enabled
      ? { share_enabled: true, share_token: newShareToken() }
      : { share_enabled: false, share_token: null };
    const { data: row, error } = await supabase
      .from("intel_talent_builds")
      .update(patch)
      .eq("id", data.id)
      .eq("user_id", user.id)
      .select(
        "id, name, description, notes, activity, class_slug, level_cap, allocation, points_spent, hero_id, share_enabled, share_token, updated_at",
      )
      .maybeSingle();
    if (error || !row) return { ok: false as const, message: error ? storageMessage(error) : "Share update failed." };
    return { ok: true as const, build: mapTalentBuild(row) };
  });

export const getSharedTalentBuild = createServerFn({ method: "GET" })
  .validator((input: { token: string }) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Unavailable." };
    const token = data.token.trim();
    if (token.length < 16 || token.length > 128) {
      return { ok: false as const, message: "Shared build not found." };
    }
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };

    const rpc = await supabase.rpc("get_shared_talent_build", { p_token: token });
    if (!rpc.error && rpc.data && typeof rpc.data === "object") {
      const row = rpc.data as Record<string, unknown>;
      return {
        ok: true as const,
        build: {
          id: "",
          name: String(row["name"] ?? ""),
          description: (row["description"] as string | null) ?? null,
          notes: null,
          activity: row["activity"] as IntelActivity,
          classSlug: String(row["class_slug"] ?? ""),
          levelCap: Number(row["level_cap"] ?? 60),
          allocation: (row["allocation"] as TalentAllocation) ?? {},
          pointsSpent: Number(row["points_spent"] ?? 0),
          heroId: null,
          shareEnabled: true,
          shareToken: null,
          updatedAt: String(row["updated_at"] ?? ""),
        } satisfies TalentBuildDto,
      };
    }
    if (rpc.error && !/could not find the function|schema cache/i.test(rpc.error.message)) {
      return { ok: false as const, message: "Shared build not found." };
    }

    // Before the token RPC is applied, keep the previous owner-checked lookup.
    // The broad shared-read policy is removed by the sharing migration.
    const { data: row, error } = await supabase
      .from("intel_talent_builds")
      .select(
        "id, name, description, notes, activity, class_slug, level_cap, allocation, points_spent, hero_id, share_enabled, share_token, updated_at",
      )
      .eq("share_token", token)
      .eq("share_enabled", true)
      .maybeSingle();
    if (error || !row) return { ok: false as const, message: "Shared build not found." };
    const build = mapTalentBuild(row);
    return {
      ok: true as const,
      build: { ...build, id: "", notes: null, heroId: null, shareToken: null } satisfies TalentBuildDto,
    };
  });

/** Item as stored in intel_hero_equipment_snaps.items (older rows lack stats/slotName). */
export type SnapshotItem = {
  id: number;
  slot: string;
  slotName?: string;
  name: string;
  quality: string;
  itemLevel: number | null;
  iconUrl: string | null;
  stats?: string[];
  subclass?: string | null;
};

export type EquipmentSnapshotDto = {
  id: string;
  capturedAt: string;
  itemLevel: number | null;
  items: SnapshotItem[];
};

export const getHeroIntelligenceContext = createServerFn({ method: "GET" })
  .validator((input: { heroId: string }) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) {
      return { ok: false as const, message: "Accounts unavailable." };
    }
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };

    let { data: heroRow, error } = await supabase
      .from("heroes")
      .select(HERO_SELECT)
      .eq("id", data.heroId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (isMissingGenderColumn(error)) {
      ({ data: heroRow, error } = await supabase
        .from("heroes")
        .select(HERO_SELECT_WITHOUT_GENDER)
        .eq("id", data.heroId)
        .eq("user_id", user.id)
        .maybeSingle());
    }
    if (error || !heroRow) return { ok: false as const, message: "Hero not found." };

    const hero = toHero(heroRow);
    const lookup = await resolveCharacterLookup(hero.firstName, hero.lastName);
    const character: Character | null = lookup.status === "ok" ? lookup.character : null;
    const liveTalents = await fetchForeverSpecializations(hero.firstName, hero.lastName);
    const classSlug = classNameToSlug(hero.className ?? character?.className ?? "");

    // Equipment snapshot (deduped by fingerprint)
    if (character) {
      const fp = fingerprintItems(character.items);
      const slim: SnapshotItem[] = character.items.map((i) => ({
        id: i.id,
        slot: i.slot,
        slotName: i.slotName,
        name: i.name,
        quality: i.quality,
        itemLevel: i.itemLevel ?? null,
        iconUrl: i.iconUrl ?? null,
        stats: i.stats,
        subclass: i.subclass ?? null,
      }));
      await supabase.from("intel_hero_equipment_snaps").upsert(
        {
          user_id: user.id,
          hero_id: hero.id,
          items: slim,
          item_level: character.itemLevel ?? null,
          fingerprint: fp,
          source: "blizzard",
        },
        { onConflict: "hero_id,fingerprint", ignoreDuplicates: true },
      );
    }

    if (liveTalents.state === "loaded") {
      const fp = JSON.stringify(
        liveTalents.talents.map((t) => `${t.name}:${t.rank}`).sort(),
      );
      await supabase.from("intel_hero_talent_snaps").upsert(
        {
          user_id: user.id,
          hero_id: hero.id,
          payload: liveTalents,
          fingerprint: fp.slice(0, 200),
          source: "blizzard",
        },
        { onConflict: "hero_id,fingerprint", ignoreDuplicates: true },
      );
    }

    const { data: snaps } = await supabase
      .from("intel_hero_equipment_snaps")
      .select("id, items, item_level, captured_at, fingerprint")
      .eq("hero_id", hero.id)
      .eq("user_id", user.id)
      .order("captured_at", { ascending: false })
      .limit(20);

    const equipmentHistory: EquipmentSnapshotDto[] = (snaps ?? []).map((s) => ({
      id: String(s.id),
      capturedAt: String(s.captured_at),
      itemLevel: typeof s.item_level === "number" ? s.item_level : null,
      items: Array.isArray(s.items) ? (s.items as SnapshotItem[]) : [],
    }));

    return {
      ok: true as const,
      hero,
      character,
      classSlug,
      liveTalents,
      equipmentHistory,
      providers: getIntelligenceProviderReport(),
    };
  });

export type GearSetDto = {
  id: string;
  name: string;
  description: string | null;
  notes: string | null;
  activity: IntelActivity;
  slots: Record<string, { itemId: number; itemName?: string; iconUrl?: string; obtained?: boolean }>;
  heroId: string | null;
  updatedAt: string;
};

function mapGearSet(row: Record<string, unknown>): GearSetDto {
  return {
    id: String(row["id"]),
    name: String(row["name"]),
    description: (row["description"] as string | null) ?? null,
    notes: (row["notes"] as string | null) ?? null,
    activity: row["activity"] as IntelActivity,
    slots: (row["slots"] as GearSetDto["slots"]) ?? {},
    heroId: (row["hero_id"] as string | null) ?? null,
    updatedAt: String(row["updated_at"]),
  };
}

export const listMyGearSets = createServerFn({ method: "GET" }).handler(async () => {
  if (!isSupabaseConfigured()) return { ok: false as const, sets: [] as GearSetDto[], message: "Accounts unavailable." };
  const supabase = getSupabaseServerClient();
  const user = await getAuthUser(supabase);
  if (!user) return { ok: false as const, sets: [], message: "Sign in required." };
  const { data, error } = await supabase
    .from("intel_gear_sets")
    .select("id, name, description, notes, activity, slots, hero_id, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) return { ok: false as const, sets: [], message: storageMessage(error) };
  return { ok: true as const, sets: (data ?? []).map((r) => mapGearSet(r)) };
});

const gearSetSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(4000).optional(),
  activity: activitySchema.default("custom"),
  slots: z.record(
    z.string(),
    z.object({
      itemId: z.number().int().positive(),
      itemName: z.string().optional(),
      iconUrl: z.string().optional(),
      obtained: z.boolean().optional(),
    }),
  ),
  heroId: z.string().uuid().nullable().optional(),
});

export const saveGearSet = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof gearSetSchema>) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Accounts unavailable." };
    const parsed = gearSetSchema.safeParse(data);
    if (!parsed.success) return { ok: false as const, message: "Invalid gear set." };
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };

    const payload = {
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      notes: parsed.data.notes ?? null,
      activity: parsed.data.activity,
      slots: parsed.data.slots,
      hero_id: parsed.data.heroId ?? null,
      is_bis_claim: false,
      data_source: "user",
    };

    if (parsed.data.id) {
      const { data: row, error } = await supabase
        .from("intel_gear_sets")
        .update(payload)
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .select("id, name, description, notes, activity, slots, hero_id, updated_at")
        .maybeSingle();
      if (error || !row) return { ok: false as const, message: error ? storageMessage(error) : "Update failed." };
      return { ok: true as const, set: mapGearSet(row) };
    }

    const { data: row, error } = await supabase
      .from("intel_gear_sets")
      .insert(payload)
      .select("id, name, description, notes, activity, slots, hero_id, updated_at")
      .maybeSingle();
    if (error || !row) return { ok: false as const, message: error ? storageMessage(error) : "Save failed." };
    return { ok: true as const, set: mapGearSet(row) };
  });

export const deleteGearSet = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    if (!isSupabaseConfigured()) return { ok: false as const, message: "Accounts unavailable." };
    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false as const, message: "Sign in required." };
    const { error } = await supabase
      .from("intel_gear_sets")
      .delete()
      .eq("id", data.id)
      .eq("user_id", user.id);
    if (error) return { ok: false as const, message: storageMessage(error) };
    return { ok: true as const };
  });
