import { describe, expect, it } from "vitest";

import { formatPlayerId, normalizePlayerId } from "@/lib/player-id";

describe("Player ID for Social", () => {
  it("normalizes dashed and spaced input", () => {
    expect(normalizePlayerId("abcd-efgh-jk23")).toBe("ABCDEFGHJK23");
    expect(normalizePlayerId("ABCD EFGH JK23")).toBe("ABCDEFGHJK23");
  });

  it("rejects invalid ids", () => {
    expect(normalizePlayerId("ABC")).toBeNull();
    expect(normalizePlayerId("ABCD0EFGHJK2")).toBeNull(); // 0 not in alphabet
  });

  it("formats for display", () => {
    expect(formatPlayerId("ABCDEFGHJK23")).toBe("ABCD-EFGH-JK23");
  });
});
