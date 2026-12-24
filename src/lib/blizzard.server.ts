import { countsTowardItemLevel, resolveCharacterItemLevel, validItemLevel } from "./equipment";
import { fdbGetItem } from "./intelligence/providers/foreverdb-api";
import {
  SLOT_LABELS,
  type Character,
  type CharacterProfession,
  type EquippedItem,
  type ItemEnchantmentLine,
  type ItemSetInfo,
  type ItemSocketLine,
  type ItemSpellLine,
  type ItemStatLine,
  type Quality,
  type Realm,
  type SlotType,
} from "./wow-types";

const API = "https://eu.api.blizzard.com";
const LOCALE = "en_GB";
export const NAMESPACES = {
  profile: "profile-forever-eu",
  dynamic: "dynamic-forever-eu",
  static: "static-forever-eu",
};

let cachedToken: { value: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string> | null = null;

export async function getAccessToken(clientId: string, clientSecret: string): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  if (tokenRequest) return tokenRequest;
  tokenRequest = requestAccessToken(clientId, clientSecret).finally(() => {
    tokenRequest = null;
  });
  return tokenRequest;
}

async function requestAccessToken(clientId: string, clientSecret: string): Promise<string> {
  const res = await fetch("https://oauth.battle.net/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error("Blizzard token request failed", res.status, await res.text());
    throw new Error("Could not sign in to Blizzard");
  }
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function bnet<T>(
  path: string,
  namespace: string,
  token: string,
  fresh = false,
): Promise<{ status: number; data?: T }> {
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`${API}${path}${sep}namespace=${namespace}&locale=${LOCALE}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      ...(fresh ? { "Cache-Control": "no-cache" } : {}),
    },
    cache: fresh ? "no-store" : "default",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return { status: res.status };
  return { status: res.status, data: (await res.json()) as T };
}

interface BnetName {
  name: string;
  type?: string;
}
interface BnetProfile {
  name: string;
  surname?: string;
  name_search?: string;
  level: number;
  race: BnetName;
  character_class: BnetName;
  active_spec?: BnetName;
  faction: BnetName & { type: string };
  gender?: BnetName;
  guild?: { name: string };
  /** Absent on Forever; ruleset replaces realm. */
  realm?: { name: string; slug: string };
  ruleset?: { name: string; id: number };
  equipped_item_level?: number;
  average_item_level?: number;
  last_login_timestamp?: number;
}
interface BnetDisplay {
  display_string?: string;
}
interface BnetEquipment {
  equipped_items: Array<{
    item: { id: number };
    slot: { type: string; name: string };
    quality: { type: string; name?: string };
    name: string;
    level?: { value: number; display_string?: string };
    binding?: { type?: string; name?: string };
    inventory_type?: { name?: string };
    item_subclass?: { name: string };
    item_class?: { name?: string };
    stats?: Array<{
      display?: { display_string: string };
      is_equip_bonus?: boolean;
      is_negated?: boolean;
      value?: number;
      type?: { type?: string; name?: string };
    }>;
    weapon?: {
      damage?: { display_string: string };
      dps?: { display_string?: string };
      attack_speed?: { display_string?: string };
    };
    armor?: { display?: { display_string: string }; value?: number };
    media?: { id: number };
    durability?: BnetDisplay & { value?: number };
    unique_equipped?: string;
    description?: string;
    requirements?: {
      level?: BnetDisplay;
      playable_classes?: { display_string?: string };
    };
    enchantments?: Array<{
      display_string?: string;
      source_item?: { name?: string };
    }>;
    sockets?: Array<{
      display_string?: string;
      item?: { name?: string; id?: number };
      media?: { id: number };
      socket_type?: { name?: string };
    }>;
    spells?: Array<{
      description?: string;
      spell?: { name?: string; id?: number };
    }>;
    set?: {
      display_string?: string;
      item_set?: { name?: string; id?: number };
      items?: Array<{ item?: { name?: string }; is_equipped?: boolean }>;
      effects?: Array<{
        display_string?: string;
        is_active?: boolean;
        required_count?: number;
      }>;
    };
    transmog?: {
      display_string?: string;
      item?: { name?: string };
      second_item?: { name?: string };
    };
  }>;
}
interface BnetMedia {
  assets?: Array<{ key: string; value: string }>;
}

async function itemIcon(mediaId: number, token: string): Promise<string | undefined> {
  const r = await bnet<BnetMedia>(`/data/wow/media/item/${mediaId}`, NAMESPACES.static, token);
  return r.data?.assets?.find((a) => a.key === "icon")?.value;
}

/** Forever character slug: lowercase `{firstname}-{lastname}` (unique per region, no realm). */
export function foreverCharacterSlug(firstName: string, lastName: string): string {
  return `${firstName.trim().toLowerCase()}-${lastName.trim().toLowerCase()}`;
}

interface BnetCharacterMedia {
  assets?: Array<{ key: string; value: string }>;
}

interface BnetProfession {
  profession?: BnetName;
  specialization?: BnetName;
  tiers?: { skill_points?: number; max_skill_points?: number }[];
}

interface BnetProfessions {
  primaries?: BnetProfession[];
  secondaries?: BnetProfession[];
}

function mapProfessions(data: BnetProfessions | undefined): CharacterProfession[] | undefined {
  if (!data) return undefined;
  function group(entries: BnetProfession[], category: CharacterProfession["category"]) {
    return entries.flatMap(({ profession, specialization, tiers }) => {
      const name = profession?.name;
      const rank = tiers?.reduce(
        (best, tier) => {
          const skill = tier.skill_points;
          if (typeof skill !== "number" || !Number.isFinite(skill) || skill < 0) return best;
          return !best || skill > (best.skill_points ?? -1) ? tier : best;
        },
        undefined as NonNullable<BnetProfession["tiers"]>[number] | undefined,
      );
      if (!name || rank?.skill_points === undefined) return [];
      return [
        {
          name,
          category,
          rank: rank.skill_points,
          ...(rank.max_skill_points ? { maxRank: rank.max_skill_points } : {}),
          ...(specialization?.name ? { specialization: specialization.name } : {}),
        },
      ];
    });
  }
  return [...group(data.primaries ?? [], "primary"), ...group(data.secondaries ?? [], "secondary")];
}

async function catalogItemLevel(id: number, token: string) {
  const blizzard = await bnet<{ level?: number }>(
    `/data/wow/item/${id}`,
    NAMESPACES.static,
    token,
  ).catch(() => undefined);
  if (validItemLevel(blizzard?.data?.level))
    return { level: blizzard.data.level, fromForeverDb: false };
  const forever = await fdbGetItem(id).catch(() => undefined);
  const level =
    forever?.ok && !forever.item.hidden && !forever.item.speculation
      ? forever.item.itemLevel
      : undefined;
  return validItemLevel(level) ? { level, fromForeverDb: true } : undefined;
}

function pickMediaAsset(
  assets: Array<{ key: string; value: string }> | undefined,
  keys: string[],
): string | undefined {
  if (!assets?.length) return undefined;
  for (const key of keys) {
    const hit = assets.find((a) => a.key === key)?.value;
    if (hit) return hit;
  }
  return undefined;
}

export async function fetchCharacter(
  firstName: string,
  lastName: string,
  token: string,
  fresh = false,
): Promise<Character | null> {
  const slug = foreverCharacterSlug(firstName, lastName);
  const base = `/profile/wow/character/${encodeURIComponent(slug)}`;
  const [profile, equipment, media, professions] = await Promise.all([
    bnet<BnetProfile>(base, NAMESPACES.profile, token, fresh),
    bnet<BnetEquipment>(`${base}/equipment`, NAMESPACES.profile, token, fresh),
    bnet<BnetCharacterMedia>(`${base}/character-media`, NAMESPACES.profile, token, fresh).catch(
      () => undefined,
    ),
    bnet<BnetProfessions>(`${base}/professions`, NAMESPACES.profile, token, fresh).catch(
      () => undefined,
    ),
  ]);
  if (profile.status === 404) return null;
  if (!profile.data) throw new Error(`Blizzard profile request failed (${profile.status})`);
  if (!equipment.data && equipment.status !== 404) {
    throw new Error(`Blizzard equipment request failed (${equipment.status})`);
  }

  const p = profile.data;
  const raw = (equipment.data?.equipped_items ?? []).filter((i) =>
    Object.hasOwn(SLOT_LABELS, i.slot.type),
  );
  const profileItemLevel = validItemLevel(p.equipped_item_level)
    ? p.equipped_item_level
    : p.average_item_level;
  const missingIds = new Set(
    raw
      .filter(
        (i) => countsTowardItemLevel(i.slot.type as SlotType) && !validItemLevel(i.level?.value),
      )
      .map((i) => i.item.id),
  );
  const itemLevels = new Map([...missingIds].map((id) => [id, catalogItemLevel(id, token)]));
  const mappedItems = await Promise.all(
    raw.map(async (i) => {
      const [item, catalogLevel] = await Promise.all([
        mapEquippedItem(i, token),
        itemLevels.get(i.item.id),
      ]);
      if (validItemLevel(item.itemLevel) || !catalogLevel) return { item, fromForeverDb: false };
      return {
        item: { ...item, itemLevel: catalogLevel.level },
        fromForeverDb: catalogLevel.fromForeverDb,
      };
    }),
  );
  const items = mappedItems.map(({ item }) => item);
  const gear = items.filter((i) => countsTowardItemLevel(i.slot));
  const itemLevel = resolveCharacterItemLevel(profileItemLevel, gear);

  const faction =
    p.faction?.type === "HORDE" ? "HORDE" : p.faction?.type === "ALLIANCE" ? "ALLIANCE" : "NEUTRAL";
  const rulesetOrRealm = p.ruleset?.name ?? p.realm?.name ?? "Forever";
  const rulesetOrRealmSlug = p.realm?.slug ?? rulesetOrRealm.toLowerCase().replace(/\s+/g, "-");
  const assets = media?.data?.assets;
  return {
    name: p.name,
    surname: p.surname ?? lastName.trim(),
    realm: rulesetOrRealm,
    realmSlug: rulesetOrRealmSlug,
    level: p.level,
    race: p.race?.name ?? "Unknown",
    className: p.character_class?.name ?? "Adventurer",
    spec: p.active_spec?.name,
    faction,
    gender: p.gender?.name,
    guild: p.guild?.name,
    itemLevel,
    itemLevelsFromForeverDb: mappedItems.some(({ fromForeverDb }) => fromForeverDb),
    itemLevelCoverage:
      !validItemLevel(profileItemLevel) && itemLevel !== undefined
        ? {
            known: gear.filter((item) => validItemLevel(item.itemLevel)).length,
            equipped: gear.length,
          }
        : undefined,
    professions: mapProfessions(professions?.data),
    lastLogin: p.last_login_timestamp,
    renderUrl: pickMediaAsset(assets, ["main-raw", "main-sd-raw", "main"]),
    avatarUrl: pickMediaAsset(assets, ["avatar", "avatar-sd"]),
    items,
  };
}

type BnetEquipped = BnetEquipment["equipped_items"][number];

async function mapEquippedItem(i: BnetEquipped, token: string): Promise<EquippedItem> {
  const slot = i.slot.type as SlotType;
  const statLines: ItemStatLine[] = [];
  for (const s of i.stats ?? []) {
    const text = s.display?.display_string?.trim();
    if (!text) continue;
    const line: ItemStatLine = { text };
    if (s.is_equip_bonus) line.isEquipBonus = true;
    if (s.is_negated) line.isNegated = true;
    statLines.push(line);
  }

  const armor = i.armor?.display?.display_string;
  const weaponDamage = i.weapon?.damage?.display_string;
  const stats = [weaponDamage, armor, ...statLines.map((s) => s.text)].filter(
    (s): s is string => !!s,
  );

  const enchantments: ItemEnchantmentLine[] = [];
  for (const e of i.enchantments ?? []) {
    const text = e.display_string?.trim();
    if (!text) continue;
    const line: ItemEnchantmentLine = { text };
    if (e.source_item?.name) line.sourceItemName = e.source_item.name;
    enchantments.push(line);
  }

  const sockets: ItemSocketLine[] = [];
  for (const s of i.sockets ?? []) {
    const text =
      s.display_string?.trim() ||
      (s.item?.name ? s.item.name : s.socket_type?.name ? `${s.socket_type.name} Socket` : "") ||
      "Socket";
    const line: ItemSocketLine = { text, empty: !s.item };
    if (s.item?.name) line.gemName = s.item.name;
    if (s.media) {
      const iconUrl = await itemIcon(s.media.id, token).catch(() => undefined);
      if (iconUrl) line.iconUrl = iconUrl;
    }
    sockets.push(line);
  }

  const spells: ItemSpellLine[] = [];
  for (const sp of i.spells ?? []) {
    const text = sp.description?.trim();
    if (!text) continue;
    const line: ItemSpellLine = { text };
    if (sp.spell?.name) line.spellName = sp.spell.name;
    spells.push(line);
  }

  let set: ItemSetInfo | undefined;
  if (i.set?.item_set?.name || i.set?.display_string) {
    const pieces: ItemSetInfo["pieces"] = [];
    for (const piece of i.set.items ?? []) {
      const name = piece.item?.name?.trim();
      if (!name) continue;
      const entry: ItemSetInfo["pieces"][number] = { name };
      if (typeof piece.is_equipped === "boolean") entry.equipped = piece.is_equipped;
      pieces.push(entry);
    }
    const bonuses: ItemSetInfo["bonuses"] = [];
    for (const fx of i.set.effects ?? []) {
      const text = fx.display_string?.trim();
      if (!text) continue;
      const bonus: ItemSetInfo["bonuses"][number] = { text };
      if (typeof fx.is_active === "boolean") bonus.active = fx.is_active;
      if (typeof fx.required_count === "number") bonus.requiredCount = fx.required_count;
      bonuses.push(bonus);
    }
    set = {
      name: i.set.item_set?.name ?? "Set",
      pieces,
      bonuses,
    };
    if (i.set.display_string) set.summary = i.set.display_string;
  }

  const mapped: EquippedItem = {
    id: i.item.id,
    slot,
    slotName: SLOT_LABELS[slot],
    name: i.name,
    quality: (i.quality?.type ?? "COMMON") as Quality,
    stats,
  };
  if (validItemLevel(i.level?.value)) mapped.itemLevel = i.level.value;
  if (i.item_subclass?.name) mapped.subclass = i.item_subclass.name;
  if (statLines.length) mapped.statLines = statLines;
  if (i.media) {
    const iconUrl = await itemIcon(i.media.id, token).catch(() => undefined);
    if (iconUrl) mapped.iconUrl = iconUrl;
  }
  if (i.binding?.name) mapped.binding = i.binding.name;
  if (i.inventory_type?.name) mapped.inventoryType = i.inventory_type.name;
  if (armor) mapped.armor = armor;
  if (weaponDamage) mapped.weaponDamage = weaponDamage;
  if (i.weapon?.dps?.display_string) mapped.weaponDps = i.weapon.dps.display_string;
  if (i.weapon?.attack_speed?.display_string)
    mapped.weaponSpeed = i.weapon.attack_speed.display_string;
  if (i.durability?.display_string) mapped.durability = i.durability.display_string;
  if (i.unique_equipped) mapped.uniqueEquipped = i.unique_equipped;
  if (i.description?.trim()) mapped.description = i.description.trim();
  if (i.requirements?.level?.display_string)
    mapped.levelRequirement = i.requirements.level.display_string;
  if (i.requirements?.playable_classes?.display_string) {
    mapped.classRequirement = i.requirements.playable_classes.display_string;
  }
  if (enchantments.length) mapped.enchantments = enchantments;
  if (sockets.length) mapped.sockets = sockets;
  if (spells.length) mapped.spells = spells;
  if (set) mapped.set = set;
  if (i.transmog) {
    const { item, second_item, display_string: display } = i.transmog;
    const names = [item?.name, second_item?.name].flatMap((name) =>
      name?.trim() ? [name.trim()] : [],
    );
    const displayNames =
      display
        ?.replace(/^Transmogrified to:\s*/i, "")
        .split(/\r?\n/)
        .map((name) => name.trim())
        .filter(Boolean) ?? [];
    const transmog = [...new Set([...names, ...displayNames])].join(" / ");
    if (transmog) mapped.transmog = transmog;
  }
  return mapped;
}

export async function fetchRealms(token: string): Promise<Realm[]> {
  const r = await bnet<{ realms: Array<{ name: string; slug: string }> }>(
    "/data/wow/realm/index",
    NAMESPACES.dynamic,
    token,
  );
  return (r.data?.realms ?? [])
    .map((x) => ({ name: x.name, slug: x.slug }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
