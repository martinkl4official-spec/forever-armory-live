import { afterEach, describe, expect, it, vi } from "vitest";
import { getForeverDbSlot, heroToBisSpecId } from "../foreverdb-slots";
import { fdbGetDungeon, fdbGetItem, fdbSearchItems, getFdbPage } from "./foreverdb-api";
import { foreverDbFetchJson } from "./foreverdb";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function providerResponse(data: unknown, paging = {}) {
  return Response.json({ data, meta: { build: "test-build", ...paging } });
}

describe("ForeverDB catalog", () => {
  it("requests a later page and uses the returned offset and limit for navigation", async () => {
    vi.stubEnv("FOREVERDB_API_KEY", "fixture-key");
    const fetch = vi.fn(async () =>
      providerResponse([{ id: 21, name: "Tracked Item" }], {
        total: 45,
        offset: 20,
        limit: 20,
        next: "/api/v1/items?offset=40",
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const result = await fdbSearchItems("page test", 20, 20);
    expect(result.ok).toBe(true);
    const [url] = fetch.mock.calls[0] as unknown as [URL];
    expect(url.searchParams.get("offset")).toBe("20");
    if (result.ok)
      expect(getFdbPage(result.meta, 20, result.items.length)).toEqual({
        offset: 20,
        total: 45,
        nextOffset: 40,
      });
  });

  it("preserves hidden records whose item names and stats are unavailable", async () => {
    vi.stubEnv("FOREVERDB_API_KEY", "fixture-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        providerResponse({
          id: 982623,
          name: null,
          hidden: true,
          note: "The client hides this item.",
        }),
      ),
    );
    const result = await fdbGetItem(982623);
    expect(result).toMatchObject({
      ok: true,
      item: { id: 982623, name: "Item #982623", hidden: true, note: "The client hides this item." },
    });
  });

  it("asks for the full dungeon loot table and retains the boss and trash drops", async () => {
    vi.stubEnv("FOREVERDB_API_KEY", "fixture-key");
    const drop = { itemId: 3, name: "Equipment", seenInForever: true };
    const fetch = vi.fn(async () =>
      providerResponse({
        id: 982624,
        name: "The Instance",
        bosses: [{ name: "A boss", loot: [drop] }],
        trashLoot: [drop],
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const result = await fdbGetDungeon(982624);
    const [url] = fetch.mock.calls[0] as unknown as [URL];
    expect(url.searchParams.get("loot")).toBe("full");
    expect(result).toMatchObject({
      ok: true,
      dungeon: { bosses: [{ loot: [drop] }], trashLoot: [drop] },
    });
  });

  it("coalesces overlapping requests and rejects non-provider URLs", async () => {
    vi.stubEnv("FOREVERDB_API_KEY", "fixture-key");
    const fetch = vi.fn(async () => providerResponse({}));
    vi.stubGlobal("fetch", fetch);
    expect((await foreverDbFetchJson("https://example.test/api/v1/items")).ok).toBe(false);
    expect((await foreverDbFetchJson("/api/v1/../../elsewhere")).ok).toBe(false);
    await Promise.all([
      foreverDbFetchJson("/api/v1/test-coalescing"),
      foreverDbFetchJson("/api/v1/test-coalescing"),
    ]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      new URL("https://api.foreverdb.net/api/v1/test-coalescing"),
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("uses ForeverDB equipment keys rather than invented names", () => {
    expect(getForeverDbSlot("shoulder")).toBe("SHOULDER");
    expect(getForeverDbSlot("wrist")).toBe("WRIST");
    expect(getForeverDbSlot("main")).toBe("MAIN_HAND");
    expect(getForeverDbSlot("off")).toBe("OFF_HAND");
    expect(getForeverDbSlot("finger1")).toBe("FINGER_1");
    expect(getForeverDbSlot("trinket1")).toBe("TRINKET_1");
    expect(heroToBisSpecId("Hunter", "Beast Mastery")).toBe("hunter-beast-mastery");
  });
});
