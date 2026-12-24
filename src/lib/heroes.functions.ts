import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { withPreviousPortrait } from "./character-portrait";
import { resolveCharacterLookup } from "./character-lookup.server";
import {
  HERO_SELECT,
  HERO_SELECT_WITHOUT_GENDER,
  isMissingGenderColumn,
} from "./hero-gender";
import type { Hero } from "./journey-types";
import { getAuthUser, getSupabaseServerClient, isSupabaseConfigured } from "./supabase.server";
import type { Character } from "./wow-types";

const namePart = z
  .string()
  .trim()
  .regex(/^\p{L}{2,12}$/u, "Each name is 2–12 letters");

const heroNameSchema = z.object({
  firstName: namePart,
  lastName: namePart,
});

interface HeroRow {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  race: string | null;
  gender?: NonNullable<Hero["gender"]> | null;
  class_name: string | null;
  spec: string | null;
  faction: Character["faction"] | null;
  level: number | null;
  item_level: number | null;
  realm: string | null;
  render_url: string | null;
  avatar_url: string | null;
  is_primary: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export function toHero(row: HeroRow): Hero {
  return {
    id: row.id,
    userId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    race: row.race,
    gender: row.gender ?? null,
    className: row.class_name,
    spec: row.spec,
    faction: row.faction,
    level: row.level,
    itemLevel: row.item_level,
    realm: row.realm,
    renderUrl: row.render_url,
    avatarUrl: row.avatar_url,
    isPrimary: row.is_primary,
    lastSyncedAt: row.last_synced_at,
    createdAt: row.created_at,
  };
}

function blizzardGender(lookup: { source: "blizzard" | "sample"; character: Character }) {
  if (lookup.source !== "blizzard") return null;
  const gender = lookup.character.gender?.trim().toLowerCase();
  return gender === "male" || gender === "female" ? gender : null;
}

function cacheFields(character: Character) {
  return {
    race: character.race,
    class_name: character.className,
    spec: character.spec ?? null,
    faction: character.faction,
    level: character.level,
    item_level: character.itemLevel ?? null,
    realm: character.realm,
    render_url: character.renderUrl ?? null,
    avatar_url: character.avatarUrl ?? null,
    last_synced_at: new Date().toISOString(),
  };
}

export type AddHeroResult =
  | { ok: true; hero: Hero }
  | { ok: false; message: string; code?: "not_found" | "duplicate" | "unauthorized" | "error" };

/**
 * Look up a Forever character on the server, then save it to the caller's roster.
 * First hero becomes primary and marks onboarding done.
 */
export const addHero = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof heroNameSchema>) => input)
  .handler(async ({ data }): Promise<AddHeroResult> => {
    const parsed = heroNameSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Check the hero name.",
        code: "error",
      };
    }
    if (!isSupabaseConfigured()) {
      return { ok: false, message: "Accounts are not available right now.", code: "error" };
    }

    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false, message: "Sign in to add a hero.", code: "unauthorized" };

    const lookup = await resolveCharacterLookup(parsed.data.firstName, parsed.data.lastName);
    if (lookup.status === "error") return { ok: false, message: lookup.message, code: "error" };
    if (lookup.status === "not_found") {
      return {
        ok: false,
        message: "No hero by that name walks Forever. Check the spelling and try again.",
        code: "not_found",
      };
    }

    const character = lookup.character;
    const lastName = character.surname?.trim();
    if (!lastName) {
      return { ok: false, message: "That character is missing a last name.", code: "error" };
    }

    const { count, error: countError } = await supabase
      .from("heroes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);
    if (countError) {
      console.error("Hero count failed", countError);
      return { ok: false, message: "Could not update your roster. Try again.", code: "error" };
    }

    const insertHero = (isPrimary: boolean, includeGender: boolean) =>
      supabase
        .from("heroes")
        .insert({
          user_id: user.id,
          first_name: character.name,
          last_name: lastName,
          is_primary: isPrimary,
          ...cacheFields(character),
          ...(includeGender ? { gender: blizzardGender(lookup) } : {}),
        })
        .select(includeGender ? HERO_SELECT : HERO_SELECT_WITHOUT_GENDER as string)
        .single<HeroRow>();

    let { data: row, error: insertError } = await insertHero((count ?? 0) === 0, true);
    if (isMissingGenderColumn(insertError)) {
      ({ data: row, error: insertError } = await insertHero((count ?? 0) === 0, false));
    }

    // A primary-index race is not a duplicate character. The roster trigger, when
    // applied, still marks the first surviving hero as primary.
    if (insertError?.code === "23505" && /heroes_one_primary_per_user/i.test(insertError.message)) {
      ({ data: row, error: insertError } = await insertHero(false, true));
      if (isMissingGenderColumn(insertError)) {
        ({ data: row, error: insertError } = await insertHero(false, false));
      }
    }

    if (insertError) {
      if (insertError.code === "23505") {
        return { ok: false, message: "That hero is already on your journey.", code: "duplicate" };
      }
      console.error("Hero insert failed", insertError);
      return { ok: false, message: "Could not add that hero. Try again.", code: "error" };
    }
    if (!row) return { ok: false, message: "Could not add that hero. Try again.", code: "error" };

    if (row.is_primary) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ onboarding_done: true })
        .eq("id", user.id);
      if (profileError) console.error("Onboarding flag update failed", profileError);
    }

    return { ok: true, hero: toHero(row) };
  });

/** Current player's roster, primary first. A storage failure throws instead of looking empty. */
export const listMyHeroes = createServerFn({ method: "GET" }).handler(async (): Promise<Hero[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseServerClient();
  const user = await getAuthUser(supabase);
  if (!user) return [];

  let { data, error } = await supabase
    .from("heroes")
    .select(HERO_SELECT)
    .eq("user_id", user.id)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true })
    .returns<HeroRow[]>();

  if (isMissingGenderColumn(error)) {
    ({ data, error } = await supabase
      .from("heroes")
      .select(HERO_SELECT_WITHOUT_GENDER)
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true })
      .returns<HeroRow[]>());
  }

  if (error) {
    console.error("List heroes failed", error);
    throw new Error("Roster unavailable.");
  }
  return (data ?? []).map(toHero);
});

export type HeroMutationResult =
  { ok: true; remainingCount: number } | { ok: false; message: string };

const heroIdSchema = z.object({
  heroId: z.string().uuid("Invalid hero."),
});

/** Remove a hero from the roster. If it was primary, promotes the oldest remaining. */
export const removeHero = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof heroIdSchema>) => input)
  .handler(async ({ data }): Promise<HeroMutationResult> => {
    const parsed = heroIdSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid hero." };
    if (!isSupabaseConfigured())
      return { ok: false, message: "Accounts are not available right now." };

    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false, message: "Sign in to manage heroes." };

    const rpc = await supabase.rpc("remove_hero", { p_hero_id: parsed.data.heroId });
    if (!rpc.error && typeof rpc.data === "number") {
      return { ok: true, remainingCount: rpc.data };
    }
    if (rpc.error && !/could not find the function|schema cache/i.test(rpc.error.message)) {
      console.error("Hero remove failed", rpc.error);
      return { ok: false, message: "Could not remove that hero. Try again." };
    }

    const { data: existing, error: loadError } = await supabase
      .from("heroes")
      .select("id, is_primary")
      .eq("id", parsed.data.heroId)
      .eq("user_id", user.id)
      .maybeSingle<{ id: string; is_primary: boolean }>();

    if (loadError) {
      console.error("Hero load for delete failed", loadError);
      return { ok: false, message: "Could not remove that hero. Try again." };
    }
    if (!existing) return { ok: false, message: "That hero is not on your journey." };

    const { error: deleteError } = await supabase
      .from("heroes")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (deleteError) {
      console.error("Hero delete failed", deleteError);
      return { ok: false, message: "Could not remove that hero. Try again." };
    }

    if (existing.is_primary) {
      const { data: next } = await supabase
        .from("heroes")
        .select("id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle<{ id: string }>();

      if (next) {
        const { error: promoteError } = await supabase
          .from("heroes")
          .update({ is_primary: true })
          .eq("id", next.id)
          .eq("user_id", user.id);
        if (promoteError) console.error("Primary promote failed", promoteError);
      }
    }

    const { count } = await supabase
      .from("heroes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    return { ok: true, remainingCount: count ?? 0 };
  });

/**
 * Re-fetch a saved hero from Forever and refresh the cached display columns.
 * Returns the live character payload for the armory.
 */
export const refreshHero = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof heroIdSchema>) => input)
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; hero: Hero; character: Character; source: "blizzard" | "sample" }
      | { ok: false; message: string }
    > => {
      const parsed = heroIdSchema.safeParse(data);
      if (!parsed.success) return { ok: false, message: "Invalid hero." };
      if (!isSupabaseConfigured())
        return { ok: false, message: "Accounts are not available right now." };

      const supabase = getSupabaseServerClient();
      const user = await getAuthUser(supabase);
      if (!user) return { ok: false, message: "Sign in to refresh heroes." };

      let { data: row, error: loadError } = await supabase
        .from("heroes")
        .select(HERO_SELECT)
        .eq("id", parsed.data.heroId)
        .eq("user_id", user.id)
        .maybeSingle<HeroRow>();

      if (isMissingGenderColumn(loadError)) {
        ({ data: row, error: loadError } = await supabase
          .from("heroes")
          .select(HERO_SELECT_WITHOUT_GENDER)
          .eq("id", parsed.data.heroId)
          .eq("user_id", user.id)
          .maybeSingle<HeroRow>());
      }

      if (loadError) {
        console.error("Hero load for refresh failed", loadError);
        return { ok: false, message: "Could not refresh that hero." };
      }
      if (!row) return { ok: false, message: "That hero is not on your journey." };

      const lookup = await resolveCharacterLookup(row.first_name, row.last_name, true);
      if (lookup.status === "error") return { ok: false, message: lookup.message };
      if (lookup.status === "not_found") {
        return { ok: false, message: "That hero no longer appears in the Forever armory." };
      }

      const character = withPreviousPortrait(lookup.character, {
        renderUrl: row.render_url ?? undefined,
        avatarUrl: row.avatar_url ?? undefined,
      });
      let { data: updated, error: updateError } = await supabase
        .from("heroes")
        .update({
          ...cacheFields(character),
          gender: blizzardGender(lookup) ?? row.gender ?? null,
          item_level: character.itemLevel ?? row.item_level,
        })
        .eq("id", row.id)
        .eq("user_id", user.id)
        .select(HERO_SELECT)
        .single<HeroRow>();

      if (isMissingGenderColumn(updateError)) {
        ({ data: updated, error: updateError } = await supabase
          .from("heroes")
          .update({
            ...cacheFields(character),
            item_level: character.itemLevel ?? row.item_level,
          })
          .eq("id", row.id)
          .eq("user_id", user.id)
          .select(HERO_SELECT_WITHOUT_GENDER)
          .single<HeroRow>());
      }

      if (updateError || !updated) {
        console.error("Hero cache update failed", updateError);
        // Still return live character so the armory works even if cache write fails.
        return {
          ok: true,
          hero: toHero(row),
          character,
          source: lookup.source,
        };
      }

      return {
        ok: true,
        hero: toHero(updated),
        character,
        source: lookup.source,
      };
    },
  );

export const setPrimaryHero = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof heroIdSchema>) => input)
  .handler(async ({ data }): Promise<HeroMutationResult> => {
    const parsed = heroIdSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid hero." };
    if (!isSupabaseConfigured())
      return { ok: false, message: "Accounts are not available right now." };

    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return { ok: false, message: "Sign in to manage heroes." };

    const rpc = await supabase.rpc("set_primary_hero", { p_hero_id: parsed.data.heroId });
    if (!rpc.error && typeof rpc.data === "number") {
      return { ok: true, remainingCount: rpc.data };
    }
    if (rpc.error && !/could not find the function|schema cache/i.test(rpc.error.message)) {
      console.error("Set primary failed", rpc.error);
      return { ok: false, message: "Could not update primary hero." };
    }

    const { data: existing, error: loadError } = await supabase
      .from("heroes")
      .select("id")
      .eq("id", parsed.data.heroId)
      .eq("user_id", user.id)
      .maybeSingle<{ id: string }>();

    if (loadError || !existing) {
      if (loadError) console.error("Hero load for primary failed", loadError);
      return { ok: false, message: "That hero is not on your journey." };
    }

    // Clear other primaries first (partial unique index allows only one).
    const { error: clearError } = await supabase
      .from("heroes")
      .update({ is_primary: false })
      .eq("user_id", user.id)
      .eq("is_primary", true);
    if (clearError) {
      console.error("Clear primary failed", clearError);
      return { ok: false, message: "Could not update primary hero." };
    }

    const { error: setError } = await supabase
      .from("heroes")
      .update({ is_primary: true })
      .eq("id", existing.id)
      .eq("user_id", user.id);
    if (setError) {
      console.error("Set primary failed", setError);
      return { ok: false, message: "Could not update primary hero." };
    }

    const { count } = await supabase
      .from("heroes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    return { ok: true, remainingCount: count ?? 0 };
  });
