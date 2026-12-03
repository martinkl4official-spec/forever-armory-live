import { readFileSync } from "node:fs";
import path from "node:path";

import { JOURNEY_PATHS, resolveJourneyStep } from "@/lib/journey-gate";
import {
  PLAYER_ID_ALPHABET,
  PLAYER_ID_LENGTH,
  formatPlayerId,
  isPlayerId,
  normalizePlayerId,
} from "@/lib/player-id";

describe("player id", () => {
  it("normalizes dashed, spaced, and lowercase input", () => {
    expect(normalizePlayerId("abcd-efgh-jk23")).toBe("ABCDEFGHJK23");
    expect(normalizePlayerId(" ABCD EFGH JK23 ")).toBe("ABCDEFGHJK23");
  });

  it("rejects ambiguous characters and wrong lengths", () => {
    expect(normalizePlayerId("ABCD-EFGH-JK2O")).toBeNull(); // letter O
    expect(normalizePlayerId("ABCD-EFGH-JK21")).toBeNull(); // digit 1
    expect(normalizePlayerId("ABCD-EFGH")).toBeNull();
    expect(normalizePlayerId("ABCD-EFGH-JK234")).toBeNull();
  });

  it("formats for display", () => {
    expect(formatPlayerId("ABCDEFGHJK23")).toBe("ABCD-EFGH-JK23");
  });

  it("alphabet matches the database generator", () => {
    expect(PLAYER_ID_ALPHABET).toHaveLength(32);
    expect(new Set(PLAYER_ID_ALPHABET).size).toBe(32);
    const sql = readFileSync(
      path.resolve(__dirname, "../../supabase/migrations/20261120200108_journey_foundation.sql"),
      "utf8",
    );
    expect(sql).toContain(`'${PLAYER_ID_ALPHABET}'`);
    const sample = PLAYER_ID_ALPHABET.slice(0, PLAYER_ID_LENGTH);
    expect(isPlayerId(sample)).toBe(true);
  });
});

describe("journey gate", () => {
  it("sends first-time visitors to welcome", () => {
    expect(resolveJourneyStep({ welcomeSeen: false, signedIn: false, heroCount: 0 })).toBe(
      "welcome",
    );
  });

  it("sends returning signed-out visitors to auth", () => {
    expect(resolveJourneyStep({ welcomeSeen: true, signedIn: false, heroCount: 0 })).toBe("auth");
  });

  it("sends signed-in players without heroes to hero selection, even if welcome was never seen", () => {
    expect(resolveJourneyStep({ welcomeSeen: false, signedIn: true, heroCount: 0 })).toBe(
      "choose-hero",
    );
  });

  it("sends players with heroes straight to the app", () => {
    expect(resolveJourneyStep({ welcomeSeen: true, signedIn: true, heroCount: 2 })).toBe("app");
    expect(JOURNEY_PATHS.app).toBe("/app");
  });
});

describe("foundation migration", () => {
  const sql = readFileSync(
    path.resolve(__dirname, "../../supabase/migrations/20261120200108_journey_foundation.sql"),
    "utf8",
  );

  it("is additive (no destructive statements)", () => {
    expect(sql).not.toMatch(/\bdrop\s+(table|schema|column|policy|function)\b/i);
    expect(sql).not.toMatch(/\btruncate\b/i);
    expect(sql).not.toMatch(/\bdelete\s+from\b/i);
  });

  it("enables RLS on every app table", () => {
    for (const table of ["profiles", "heroes", "friendships", "play_invites"]) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it("keeps Player ID immutable for clients", () => {
    expect(sql).toContain(
      "grant update (username, onboarding_done) on public.profiles to authenticated;",
    );
  });
});
