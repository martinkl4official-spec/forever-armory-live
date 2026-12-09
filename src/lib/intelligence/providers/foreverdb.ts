import type { ProviderCapabilityReport } from "../types";

/**
 * ForeverDB adapter — prepared for activation via FOREVERDB_API_KEY.
 * Never calls the API when the key is absent.
 */
export function isForeverDbConfigured(): boolean {
  const key = process.env["FOREVERDB_API_KEY"];
  return typeof key === "string" && key.trim().length > 0;
}

export function foreverDbStatus(): ProviderCapabilityReport {
  if (!isForeverDbConfigured()) {
    return {
      id: "foreverdb",
      label: "ForeverDB API",
      status: "unconfigured",
      capabilities: ["items", "bis", "dungeons", "loot", "enchants"],
      detail: "Set FOREVERDB_API_KEY on the server to enable catalog and BiS sync.",
      attributionHtml: 'Data from <a href="https://foreverdb.net">ForeverDB.net</a>.',
    };
  }
  return {
    id: "foreverdb",
    label: "ForeverDB API",
    status: "available",
    capabilities: ["items", "bis", "dungeons", "loot", "enchants", "buffs-nerfs", "item-sets"],
    detail: "Active — BiS, item search, dungeon loot, and class changes available.",
    attributionHtml: 'Data from <a href="https://foreverdb.net">ForeverDB.net</a>.',
  };
}

export async function foreverDbFetchJson(
  path: string,
): Promise<{ ok: false; reason: string } | { ok: true; data: unknown }> {
  if (!isForeverDbConfigured()) {
    return { ok: false, reason: "ForeverDB is unconfigured." };
  }
  const key = process.env["FOREVERDB_API_KEY"]!.trim();
  // ForeverDB REST API lives at /api/v1/ — callers pass e.g. "/api/v1/bis/warrior-fury"
  const url = path.startsWith("http") ? path : `https://api.foreverdb.net${path}`;
  try {
    const res = await fetch(url, {
      headers: {
        "X-API-Key": key,
        "User-Agent": "ForeverArmory/IntelligenceV4 (+https://forever-armory-live-auiw.vercel.app)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      return { ok: false, reason: `ForeverDB HTTP ${res.status}` };
    }
    return { ok: true, data: await res.json() };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "ForeverDB request failed",
    };
  }
}
