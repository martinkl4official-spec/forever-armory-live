export const JOURNEY_TIPS = [
  "Hearthstones have a cooldown. Choose your inn wisely.",
  "Always loot the boss. Even the ones that drop nothing but gray.",
  "Repair your gear before the raid, not after the wipe.",
  "A hunter's pet is more loyal than most party members.",
  "The flight master knows the way. Trust the gryphon.",
  "Never pull the next pack while the healer is drinking.",
  "Gold is earned at the auction house, not in the dungeon.",
  "Every quest giver with a golden mark has a story to tell.",
  "Rested experience rewards those who log out at an inn.",
  "Group up for elites. Heroes rarely fall alone.",
  "Check the talent tree twice. Respecs cost gold.",
  "A full bag is a sign of a successful adventure.",
] as const;

export function pickTip(random: () => number = Math.random): string {
  return JOURNEY_TIPS[Math.floor(random() * JOURNEY_TIPS.length)] ?? JOURNEY_TIPS[0];
}
