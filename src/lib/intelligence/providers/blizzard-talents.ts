import { foreverCharacterSlug, getAccessToken, NAMESPACES } from "@/lib/blizzard.server";

import type { LiveSpecializationSnapshot, LiveTalentRank } from "../types";

interface BnetTalentEntry {
  talent?: { name?: string; id?: number };
  spell_tooltip?: { spell?: { id?: number; name?: string }; description?: string };
  rank_index?: number;
  rank?: number;
}

interface BnetSpecGroup {
  is_active?: boolean;
  specialization?: { name?: string; id?: number };
  talents?: BnetTalentEntry[];
  loadouts?: Array<{
    is_active?: boolean;
    selected_talents?: BnetTalentEntry[];
  }>;
}

interface BnetSpecializations {
  specialization_groups?: BnetSpecGroup[];
  specializations?: BnetSpecGroup[];
  active_specialization?: { name?: string };
}

function readEnv(): { id: string; secret: string } | null {
  const id = process.env["BLIZZARD_CLIENT_ID"];
  const secret = process.env["BLIZZARD_CLIENT_SECRET"];
  return id && secret ? { id, secret } : null;
}

function rankOf(entry: BnetTalentEntry): number {
  if (typeof entry.rank === "number") return entry.rank;
  if (typeof entry.rank_index === "number") return entry.rank_index + 1;
  return 1;
}

function flattenTalents(group: BnetSpecGroup): LiveTalentRank[] {
  const out: LiveTalentRank[] = [];
  const push = (entry: BnetTalentEntry) => {
    const name = entry.talent?.name ?? entry.spell_tooltip?.spell?.name;
    if (!name) return;
    const row: LiveTalentRank = { name, rank: rankOf(entry) };
    const spellId = entry.spell_tooltip?.spell?.id ?? entry.talent?.id;
    if (typeof spellId === "number") row.spellId = spellId;
    if (group.specialization?.name) row.treeName = group.specialization.name;
    out.push(row);
  };
  for (const t of group.talents ?? []) push(t);
  for (const loadout of group.loadouts ?? []) {
    if (loadout.is_active === false) continue;
    for (const t of loadout.selected_talents ?? []) push(t);
  }
  return out;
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
  if (!env) {
    return {
      available: false,
      talents: [],
      rawNote: "Blizzard credentials are not configured on this server.",
      provenance: {
        source: "blizzard",
        license: "Blizzard API Terms of Use",
        retrievedAt,
        confidence: "unavailable",
      },
    };
  }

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

    if (res.status === 404) {
      return {
        available: false,
        talents: [],
        rawNote: "Specialization data not found for this hero.",
        provenance: {
          source: "blizzard",
          license: "Blizzard API Terms of Use",
          retrievedAt,
          confidence: "unavailable",
        },
      };
    }
    if (!res.ok) {
      return {
        available: false,
        talents: [],
        rawNote: `Blizzard specializations returned HTTP ${res.status}.`,
        provenance: {
          source: "blizzard",
          license: "Blizzard API Terms of Use",
          retrievedAt,
          confidence: "unavailable",
        },
      };
    }

    const json = (await res.json()) as BnetSpecializations;
    const groups = json.specialization_groups ?? json.specializations ?? [];
    const active =
      groups.find((g) => g.is_active) ??
      groups[0];
    const talents = active ? flattenTalents(active) : [];
    const activeSpecName =
      json.active_specialization?.name ?? active?.specialization?.name;

    return {
      available: true,
      activeSpecName,
      talents,
      provenance: {
        source: "blizzard",
        license: "Blizzard API Terms of Use",
        retrievedAt,
        confidence: talents.length > 0 ? "verified" : "incomplete",
      },
    };
  } catch (err) {
    return {
      available: false,
      talents: [],
      rawNote: err instanceof Error ? err.message : "Specialization fetch failed.",
      provenance: {
        source: "blizzard",
        license: "Blizzard API Terms of Use",
        retrievedAt,
        confidence: "unavailable",
      },
    };
  }
}
