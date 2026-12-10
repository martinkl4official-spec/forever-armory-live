import "@tanstack/react-start/server-only";
import type { ProviderCapabilityReport } from "../types";

const API_ORIGIN = "https://api.foreverdb.net";
const CACHE_TIME_MS = 60_000;
const MAX_CACHE_SIZE = 128;
type FetchResult = { ok: false; reason: string } | { ok: true; data: unknown };
const recent = new Map<string, { expiresAt: number; result: FetchResult }>();
const inFlight = new Map<string, Promise<FetchResult>>();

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
      detail: "The server needs a ForeverDB developer key.",
      attributionHtml: 'Data from <a href="https://foreverdb.net">ForeverDB.net</a>.',
    };
  }
  return {
    id: "foreverdb",
    label: "ForeverDB API",
    status: "available",
    capabilities: ["items", "bis", "dungeons", "loot", "enchants", "buffs-nerfs", "item-sets"],
    detail: "Server key configured. Catalog requests check access with ForeverDB.",
    attributionHtml: 'Data from <a href="https://foreverdb.net">ForeverDB.net</a>.',
  };
}

function statusMessage(status: number) {
  switch (status) {
    case 401:
    case 403:
      return "ForeverDB denied access. Check the developer key and its permissions.";
    case 402:
      return "ForeverDB requires an active API subscription.";
    case 404:
      return "ForeverDB has no record for this request.";
    case 429:
      return "ForeverDB’s request limit was reached. Try again later.";
    default:
      return `ForeverDB temporarily returned an error (HTTP ${status}).`;
  }
}

async function requestJson(url: URL, key: string): Promise<FetchResult> {
  try {
    const res = await fetch(url, {
      headers: {
        "X-API-Key": key,
        "User-Agent": "ForeverArmory (+https://forever-armory-live-auiw.vercel.app)",
        Accept: "application/json",
      },
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return { ok: false, reason: statusMessage(res.status) };
    return { ok: true, data: await res.json() };
  } catch {
    return {
      ok: false,
      reason: "ForeverDB couldn’t be reached or returned an unreadable response.",
    };
  }
}

export async function foreverDbFetchJson(path: string): Promise<FetchResult> {
  const key = process.env["FOREVERDB_API_KEY"]?.trim();
  if (!key) return { ok: false, reason: "ForeverDB is not configured." };

  if (!path.startsWith("/api/v1/")) {
    return { ok: false, reason: "Invalid ForeverDB endpoint." };
  }
  const url = new URL(path, API_ORIGIN);
  if (url.origin !== API_ORIGIN || !url.pathname.startsWith("/api/v1/")) {
    return { ok: false, reason: "Invalid ForeverDB endpoint." };
  }
  const cacheKey = url.href;
  const cached = recent.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.result;

  const pending = inFlight.get(cacheKey);
  if (pending) return pending;

  const task = requestJson(url, key)
    .then((result) => {
      if (result.ok) {
        recent.delete(cacheKey);
        recent.set(cacheKey, { result, expiresAt: Date.now() + CACHE_TIME_MS });
        while (recent.size > MAX_CACHE_SIZE) {
          const oldest = recent.keys().next().value;
          if (oldest) recent.delete(oldest);
        }
      }
      return result;
    })
    .finally(() => inFlight.delete(cacheKey));
  inFlight.set(cacheKey, task);
  return task;
}
