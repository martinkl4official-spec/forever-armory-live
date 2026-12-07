import type { TalentAllocation } from "@/lib/intelligence/types";

/** Plain-text talent build export for clipboard / download — no fabricated claims. */
export function formatTalentBuildExport(input: {
  name: string;
  classSlug: string;
  level: number;
  allocation: TalentAllocation;
  note?: string | null;
}): string {
  const lines = [
    `# ${input.name}`,
    `Class: ${input.classSlug}`,
    `Level: ${input.level}`,
    `Points: ${Object.values(input.allocation).reduce((s, n) => s + (n ?? 0), 0)}`,
    "",
    "Allocation (talentKey=ranks):",
    ...Object.entries(input.allocation)
      .filter(([, ranks]) => (ranks ?? 0) > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, ranks]) => `${key}=${ranks}`),
  ];
  if (input.note) {
    lines.push("", `Notes: ${input.note}`);
  }
  lines.push(
    "",
    "Exported from Forever Armory Eclipse. Personal plan only — not ForeverDB BiS.",
  );
  return lines.join("\n");
}
