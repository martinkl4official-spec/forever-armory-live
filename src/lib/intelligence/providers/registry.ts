import type { ProviderCapabilityReport } from "../types";
import { foreverDbStatus } from "./foreverdb";

function blizzardStatus(): ProviderCapabilityReport {
  const ok = Boolean(process.env["BLIZZARD_CLIENT_ID"] && process.env["BLIZZARD_CLIENT_SECRET"]);
  return {
    id: "blizzard",
    label: "Blizzard Forever API",
    status: ok ? "available" : "unconfigured",
    capabilities: ["character", "equipment", "specializations", "media"],
    detail: ok
      ? "Client credentials present."
      : "Set BLIZZARD_CLIENT_ID and BLIZZARD_CLIENT_SECRET.",
  };
}

function talentsForeverStatus(): ProviderCapabilityReport {
  return {
    id: "talentsforever",
    label: "Talents Forever",
    status: "available",
    capabilities: ["talent_trees", "legacy"],
    detail: "Vendored Forever class exports (CC BY 4.0).",
    attributionHtml:
      'Talent data from <a href="https://talentsforever.com">Talents Forever</a> (CC BY 4.0).',
  };
}

function wowheadStatus(): ProviderCapabilityReport {
  return {
    id: "wowhead",
    label: "Wowhead Forever tooltips",
    status: "available",
    capabilities: ["tooltips", "deep_links"],
    detail: "Official Power.js widget; no bulk database.",
    attributionHtml: 'Item tooltips by <a href="https://www.wowhead.com/forever/">Wowhead</a>.',
  };
}

export function getIntelligenceProviderReport(): ProviderCapabilityReport[] {
  return [blizzardStatus(), talentsForeverStatus(), wowheadStatus(), foreverDbStatus()];
}
