/**
 * Tests for the Gear Wishlist
 */
import { beforeEach, describe, expect, it } from "vitest";

import {
  addToWishlist,
  clearWishlist,
  isInWishlist,
  loadWishlist,
  removeFromWishlist,
  wishlistBySlot,
  type WishlistEntry,
} from "./eclipse-wishlist";

const ITEM_A: Omit<WishlistEntry, "addedAt"> = {
  itemId: 1001,
  itemName: "Sword of Test",
  itemLevel: 60,
  quality: "Epic",
  qualityId: 4,
  slot: "main-hand",
  iconUrl: null,
  url: "https://foreverdb.net/item/1001",
};

const ITEM_B: Omit<WishlistEntry, "addedAt"> = {
  itemId: 1002,
  itemName: "Shield of Test",
  itemLevel: 58,
  quality: "Rare",
  qualityId: 3,
  slot: "off-hand",
  iconUrl: null,
  url: "https://foreverdb.net/item/1002",
};

beforeEach(() => {
  clearWishlist();
});

describe("loadWishlist", () => {
  it("returns empty array when nothing saved", () => {
    expect(loadWishlist()).toEqual([]);
  });
});

describe("addToWishlist", () => {
  it("adds an item to the wishlist", () => {
    addToWishlist(ITEM_A);
    const list = loadWishlist();
    expect(list).toHaveLength(1);
    expect(list[0]!.itemId).toBe(1001);
    expect(list[0]!.itemName).toBe("Sword of Test");
  });

  it("deduplicates — adding same item twice replaces it", () => {
    addToWishlist(ITEM_A);
    addToWishlist(ITEM_A);
    expect(loadWishlist()).toHaveLength(1);
  });

  it("stores addedAt timestamp", () => {
    addToWishlist(ITEM_A);
    const entry = loadWishlist()[0];
    expect(entry?.addedAt).toBeTruthy();
    expect(new Date(entry!.addedAt).getTime()).toBeGreaterThan(0);
  });

  it("puts newest items first", () => {
    addToWishlist(ITEM_A);
    addToWishlist(ITEM_B);
    const list = loadWishlist();
    expect(list[0]!.itemId).toBe(1002);
    expect(list[1]!.itemId).toBe(1001);
  });
});

describe("removeFromWishlist", () => {
  it("removes an item by id", () => {
    addToWishlist(ITEM_A);
    addToWishlist(ITEM_B);
    removeFromWishlist(1001);
    const list = loadWishlist();
    expect(list).toHaveLength(1);
    expect(list[0]!.itemId).toBe(1002);
  });

  it("is a no-op for unknown item id", () => {
    addToWishlist(ITEM_A);
    removeFromWishlist(9999);
    expect(loadWishlist()).toHaveLength(1);
  });
});

describe("isInWishlist", () => {
  it("returns true for wishlisted items", () => {
    addToWishlist(ITEM_A);
    expect(isInWishlist(1001)).toBe(true);
  });

  it("returns false for non-wishlisted items", () => {
    expect(isInWishlist(9999)).toBe(false);
  });

  it("returns false after removal", () => {
    addToWishlist(ITEM_A);
    removeFromWishlist(1001);
    expect(isInWishlist(1001)).toBe(false);
  });
});

describe("clearWishlist", () => {
  it("removes all wishlist entries", () => {
    addToWishlist(ITEM_A);
    addToWishlist(ITEM_B);
    clearWishlist();
    expect(loadWishlist()).toEqual([]);
  });
});

describe("wishlistBySlot", () => {
  it("groups items by slot", () => {
    addToWishlist(ITEM_A);
    addToWishlist(ITEM_B);
    const entries = loadWishlist();
    const grouped = wishlistBySlot(entries);
    expect(grouped.has("main-hand")).toBe(true);
    expect(grouped.has("off-hand")).toBe(true);
    expect(grouped.get("main-hand")).toHaveLength(1);
  });

  it("uses 'Other' for null slots", () => {
    addToWishlist({ ...ITEM_A, slot: null });
    const entries = loadWishlist();
    const grouped = wishlistBySlot(entries);
    expect(grouped.has("Other")).toBe(true);
  });

  it("handles empty wishlist", () => {
    const grouped = wishlistBySlot([]);
    expect(grouped.size).toBe(0);
  });
});
