import { foreverCharacterSlug, getAccessToken, NAMESPACES } from "@/lib/blizzard.server";

import type {
  IntelProvenance,
  LiveSpecializationSnapshot,
  LiveTalentRank,
  LiveTreeSummary,
} from "../types";

interface BnetTalentEntry {
  talent?: { name?: string; id?: number };
  spell_tooltip?: { spell?: { id?: number; name?: string }; description?: string };
  talent_rank?: number;
  rank_index?: number;
  rank?: number;
}

/** Forever: specialization_groups[].specializations[] — one entry per talent tree. */
interface BnetTreeSpec {
  specialization_name?: string;
  specialization?: { name?: string; id?: number };
  spent_points?: number;
  talents?: BnetTalentEntry[];
}

interface BnetSpecGroup {
  is_active?: boolean;
  specializations?: BnetTreeSpec[];
  specialization?: { name?: string; id?: number };
  talents?: BnetTalentEntry[];
}

interface BnetSpecializations {
  specialization_groups?: BnetSpecGroup[];
  active_specialization?: { name?: string };
}

function readEnv(): { id: string; secret: string } | null {
  const id = process.env["BLIZZARD_CLIENT_ID"];
  const secret = process.env["BLIZZARD_CLIENT_SECRET"];
  return id && secret ? { id, secret } : null;
}

function rankOf(entry: BnetTalentEntry): number {
  if (typeof entry.talent_rank === "number") return entry.talent_rank;
  if (typeof entry.rank === "number") return entry.rank;
  if (typeof entry.rank_index === "number") return entry.rank_index + 1;
  return 1;
}

function toRank(entry: BnetTalentEntry, treeName: string | undefined): LiveTalentRank | null {
  const name = entry.talent?.name ?? entry.spell_tooltip?.spell?.name;
  if (!name) return null;
  const row: LiveTalentRank = { name, rank: rankOf(entry) };
  const spellId = entry.spell_tooltip?.spell?.id;
  if (typeof spellId === "number") row.spellId = spellId;
  if (treeName) row.treeName = treeName;
  return row;
}

export function parseForeverSpecializations(
  json: BnetSpecializations,
): Pick<LiveSpecializationSnapshot, "activeSpecName" | "trees" | "talents"> {
  const groups = json.specialization_groups ?? [];
  const active = groups.find((g) => g.is_active) ?? groups[0];
  const trees: LiveTreeSummary[] = [];
  const talents: LiveTalentRank[] = [];
  if (active) {
    for (const spec of active.specializations ?? []) {
      const treeName = spec.specialization_name ?? spec.specialization?.name ?? "";
      const ranks = (spec.talents ?? [])
        .map((t) => toRank(t, treeName || undefined))
        .filter((r): r is LiveTalentRank => r !== null);
      talents.push(...ranks);
      trees.push({
        name: treeName,
        spentPoints:
          typeof spec.spent_points === "number"
            ? spec.spent_points
            : ranks.reduce((s, r) => s + r.rank, 0),
        talentCount: ranks.length,
      });
    }
    for (const t of active.talents ?? []) {
      const r = toRank(t, active.specialization?.name);
      if (r) talents.push(r);
    }
  }
  const dominant = [...trees].sort((a, b) => b.spentPoints - a.spentPoints)[0];
  const activeSpecName =
    json.active_specialization?.name ??
    (dominant && dominant.spentPoints > 0 ? dominant.name : undefined);
  return { activeSpecName, trees, talents };
}

function unavailable(rawNote: string, retrievedAt: string): LiveSpecializationSnapshot {
  return {
    available: false,
    state: "unavailable",
    trees: [],
    talents: [],
    rawNote,
    provenance: provenance(retrievedAt, "unavailable"),
  };
}

function provenance(
  retrievedAt: string,
  confidence: IntelProvenance["confidence"],
): IntelProvenance {
  return {
    source: "blizzard",
    license: "Blizzard API Terms of Use",
    retrievedAt,
    confidence,
  };
}

/**
 * Fetch Forever character specializations/talents when Blizzard credentials exist.
 * Additive — does not alter existing fetchCharacter().
 */
export async function fetchForeverSpecializations(
  firstName: string,
  lastName: string,
): Promise<LiveSpecializationSnapshot> {
  const retrievedAt = new Date().toISOString();
  const env = readEnv();
  if (!env) return unavailable("Blizzard credentials are not configured on this server.", retrievedAt);

  try {
    const token = await getAccessToken(env.id, env.secret);
    const slug = foreverCharacterSlug(firstName, lastName);
    const url =
      `https://eu.api.blizzard.com/profile/wow/character/${encodeURIComponent(slug)}/specializations` +
      `?namespace=${NAMESPACES.profile}&locale=en_GB`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12_000),
    });

    if (res.status === 404) return unavailable("Specialization data not found for this hero.", retrievedAt);
    if (!res.ok) return unavailable(`Blizzard specializations returned HTTP ${res.status}.`, retrievedAt);

    const json = (await res.json()) as BnetSpecializations;
    if (!Array.isArray(json.specialization_groups)) {
      return unavailable("Blizzard returned no specialization groups.", retrievedAt);
    }
    const parsed = parseForeverSpecializations(json);
    const spent = parsed.trees.reduce((s, t) => s + t.spentPoints, 0);
    const state = parsed.talents.length > 0 ? "loaded" : spent === 0 ? "empty" : "unavailable";
    return {
      available: state !== "unavailable",
      state,
      ...parsed,
      provenance: provenance(retrievedAt, state === "loaded" ? "verified" : "incomplete"),
    };
  } catch (err) {
    return unavailable(err instanceof Error ? err.message : "Specialization fetch failed.", retrievedAt);
  }
}
