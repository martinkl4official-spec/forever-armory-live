import type { VisualQuality } from "@/lib/ascension";

export function qualityLabel(q: VisualQuality): string {
  switch (q) {
    case "high":
      return "High atmosphere";
    case "medium":
      return "Balanced";
    case "low":
      return "Battery saver";
    default:
      return q;
  }
}
