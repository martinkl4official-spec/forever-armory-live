/**
 * Gear Wishlist — per-slot item pins from Item Explorer.
 * Stored in localStorage, never synced to server.
 */

export interface WishlistEntry {
  itemId: number;
  itemName: string;
  itemLevel: number;
  quality: string;
  qualityId: number;
  slot: string | null;
  iconUrl: string | null;
  url: string;
  addedAt: string;
}

const KEY = "fa-eclipse-wishlist-v1";
const MAX = 50;

export function loadWishlist(): WishlistEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WishlistEntry[];
  } catch {
    return [];
  }
}

export function saveWishlist(entries: WishlistEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX)));
  } catch {
    // ignore storage errors
  }
}

export function addToWishlist(entry: Omit<WishlistEntry, "addedAt">): WishlistEntry[] {
  const list = loadWishlist().filter((e) => e.itemId !== entry.itemId);
  const newEntry: WishlistEntry = { ...entry, addedAt: new Date().toISOString() };
  const updated = [newEntry, ...list].slice(0, MAX);
  saveWishlist(updated);
  return updated;
}

export function removeFromWishlist(itemId: number): WishlistEntry[] {
  const updated = loadWishlist().filter((e) => e.itemId !== itemId);
  saveWishlist(updated);
  return updated;
}

export function isInWishlist(itemId: number): boolean {
  return loadWishlist().some((e) => e.itemId === itemId);
}

export function clearWishlist(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Group wishlist entries by slot */
export function wishlistBySlot(entries: WishlistEntry[]): Map<string, WishlistEntry[]> {
  const map = new Map<string, WishlistEntry[]>();
  for (const entry of entries) {
    const key = entry.slot ?? "Other";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(entry);
  }
  return map;
}
