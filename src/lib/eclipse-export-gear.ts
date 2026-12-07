import type { GearSetDto } from "@/lib/intelligence.functions";

/** Plain-text personal gear target export — never labeled as BiS. */
export function formatGearSetExport(set: Pick<GearSetDto, "name" | "activity" | "slots" | "description" | "notes">): string {
  const lines = [
    `# ${set.name}`,
    `Activity: ${set.activity}`,
    set.description ? `Description: ${set.description}` : null,
    "",
    "Slots (personal target):",
    ...Object.entries(set.slots).map(([slot, item]) => {
      const obtained = item.obtained ? "obtained" : "missing";
      const name = item.itemName ?? `item#${item.itemId}`;
      return `- ${slot}: ${name} (${obtained})`;
    }),
  ].filter((line): line is string => line != null);

  if (set.notes) {
    lines.push("", `Notes: ${set.notes}`);
  }
  lines.push(
    "",
    "Exported from Forever Armory Eclipse. Personal target only — not ForeverDB BiS.",
  );
  return lines.join("\n");
}
