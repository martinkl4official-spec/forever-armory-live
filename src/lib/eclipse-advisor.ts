import type { EquippedItem } from "@/lib/wow-types";
import { talentPointsForLevel } from "@/lib/intelligence/types";

export type AdvisorTip = {
  id: string;
  title: string;
  detail: string;
  href?: "/app/intelligence" | "/app/heroes" | "/app/social" | "/app/compare" | "/onboarding/hero";
  tone: "info" | "action" | "good";
};

const CORE_SLOT_COUNT = 17;

/** Rule-based tips from verified local signals only — never invents BiS. */
export function buildAdvisorTips(input: {
  hasHero: boolean;
  level: number | null;
  itemLevel: number | null;
  equippedCount: number | null;
  liveTalentPoints: number | null;
  liveTalentState: "loaded" | "empty" | "unavailable" | null;
  talentBuildCount: number | null;
  gearSetCount: number | null;
  socialAlerts: number;
}): AdvisorTip[] {
  const tips: AdvisorTip[] = [];

  if (!input.hasHero) {
    tips.push({
      id: "claim-hero",
      title: "Claim your first Forever hero",
      detail: "Intelligence and armory context unlock after you save a character.",
      href: "/onboarding/hero",
      tone: "action",
    });
    return tips;
  }

  const level = input.level ?? 1;
  const available = talentPointsForLevel(level);

  if (input.liveTalentState === "empty") {
    tips.push({
      id: "talents-empty",
      title: "No talents allocated yet",
      detail: `You have ${available} talent points available at level ${level}. Plan a build in Intelligence.`,
      href: "/app/intelligence",
      tone: "action",
    });
  } else if (input.liveTalentState === "loaded" && input.liveTalentPoints != null) {
    const remaining = Math.max(0, available - input.liveTalentPoints);
    if (remaining > 0) {
      tips.push({
        id: "talents-remaining",
        title: `${remaining} talent point${remaining === 1 ? "" : "s"} still available`,
        detail: `Live allocation is ${input.liveTalentPoints}/${available}. Compare or finish the tree in the calculator.`,
        href: "/app/intelligence",
        tone: "action",
      });
    } else {
      tips.push({
        id: "talents-full",
        title: "Talent points fully spent",
        detail: "Save a personal build so you can switch specs without guessing.",
        href: "/app/intelligence",
        tone: "good",
      });
    }
  } else if (input.liveTalentState === "unavailable") {
    tips.push({
      id: "talents-manual",
      title: "Live talents unavailable",
      detail: "The Forever calculator still works — draft and save builds manually.",
      href: "/app/intelligence",
      tone: "info",
    });
  }

  const emptySlots = input.equippedCount === null ? null : Math.max(0, CORE_SLOT_COUNT - input.equippedCount);
  if (emptySlots !== null && emptySlots > 0) {
    tips.push({
      id: "empty-slots",
      title: `${emptySlots} core slot${emptySlots === 1 ? "" : "s"} empty`,
      detail: "Review your equipment and save the items you want to collect.",
      href: "/app/intelligence",
      tone: "action",
    });
  } else if (emptySlots === 0) {
    tips.push({
      id: "gear-full",
      title: "Core slots filled",
      detail: input.itemLevel
        ? `Current item level ${input.itemLevel}. Capture a target set to track upgrades.`
        : "Capture a personal target set to track upgrades.",
      href: "/app/intelligence",
      tone: "good",
    });
  }

  if (input.talentBuildCount === 0) {
    tips.push({
      id: "save-build",
      title: "No saved talent builds",
      detail: "Store leveling / PvE / PvP plans in your Build Library.",
      href: "/app/intelligence",
      tone: "info",
    });
  }

  if (input.gearSetCount === 0 && input.equippedCount !== null && input.equippedCount > 0) {
    tips.push({
      id: "save-gear-set",
      title: "No personal gear targets",
      detail: "Snapshot your current kit as a target set from Gear Intelligence.",
      href: "/app/intelligence",
      tone: "info",
    });
  }

  if (input.socialAlerts > 0) {
    tips.push({
      id: "social-pulse",
      title: `${input.socialAlerts} social alert${input.socialAlerts === 1 ? "" : "s"}`,
      detail: "Friend requests or Let’s Play invites are waiting.",
      href: "/app/social",
      tone: "action",
    });
  }

  if (input.level != null && input.level < 60) {
    tips.push({
      id: "level-up",
      title: `Level ${input.level} — keep climbing`,
      detail: "Re-check live talents after each level so your calculator matches Forever.",
      href: "/app/intelligence",
      tone: "info",
    });
  }

  if (
    (input.talentBuildCount ?? 0) > 0 &&
    (input.gearSetCount ?? 0) > 0 &&
    emptySlots === 0 &&
    input.socialAlerts === 0
  ) {
    tips.push({
      id: "companion-ready",
      title: "Companion stack looks solid",
      detail: "Builds and gear targets are saved. Compare heroes or invite your warband when ready.",
      href: "/app/compare",
      tone: "good",
    });
  }

  if (input.itemLevel != null && input.itemLevel > 0 && emptySlots !== null && emptySlots > 0) {
    tips.push({
      id: "ilvl-gaps",
      title: `Item level ${input.itemLevel} with open slots`,
      detail: "Fill empty core slots before chasing higher item level averages.",
      href: "/app/heroes",
      tone: "info",
    });
  }

  return tips.slice(0, 8);
}

export function countCoreEquipped(items: EquippedItem[]): number {
  const core = new Set([
    "HEAD",
    "NECK",
    "SHOULDER",
    "BACK",
    "CHEST",
    "WRIST",
    "HANDS",
    "WAIST",
    "LEGS",
    "FEET",
    "FINGER_1",
    "FINGER_2",
    "TRINKET_1",
    "TRINKET_2",
    "MAIN_HAND",
    "OFF_HAND",
    "RANGED",
  ]);
  return items.filter((i) => core.has(i.slot)).length;
}
