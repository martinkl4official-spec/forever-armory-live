import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { resolveJourneyStep } from "@/lib/journey-gate";

const migrations = [
  "20261222120100_sharing_token_hardening.sql",
  "20261222120515_social_state_hardening.sql",
  "20261222120522_roster_atomicity.sql",
].map((name) =>
  readFileSync(path.resolve(__dirname, "../../supabase/migrations", name), "utf8"),
);

describe("journey outage handling", () => {
  it("keeps a signed-in player in the app when roster storage is unavailable", () => {
    expect(
      resolveJourneyStep({
        welcomeSeen: true,
        signedIn: true,
        heroCount: 0,
        unavailable: true,
      }),
    ).toBe("app");
  });

  it("still sends a healthy empty roster to hero selection", () => {
    expect(resolveJourneyStep({ welcomeSeen: true, signedIn: true, heroCount: 0 })).toBe(
      "choose-hero",
    );
  });
});

describe("reliability migrations", () => {
  it("removes broad shared reads and returns a token projection", () => {
    const sql = migrations[0] ?? "";
    expect(sql).toContain("drop policy if exists intel_talent_builds_shared_read");
    expect(sql).toContain("get_shared_talent_build");
    expect(sql).not.toContain("'notes'");
    expect(sql).toContain("grant execute on function public.get_shared_talent_build(text) to authenticated");
  });

  it("requires the open state before friendship and invite responses", () => {
    const sql = migrations[1] ?? "";
    expect(sql).toContain("status = 'pending'");
    expect(sql).toContain("status = 'sent'");
    expect(sql).toContain("play_invites_one_open_pair");
  });

  it("makes primary changes transactional", () => {
    const sql = migrations[2] ?? "";
    expect(sql).toContain("set_primary_hero");
    expect(sql).toContain("remove_hero");
    expect(sql).toContain("for update");
  });
});
