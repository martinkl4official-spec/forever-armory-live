import { describe, expect, it } from "vitest";

import { toHero } from "@/lib/heroes.functions";

describe("toHero", () => {
  it("maps snake_case rows into the Hero shape", () => {
    const hero = toHero({
      id: "11111111-1111-1111-1111-111111111111",
      user_id: "22222222-2222-2222-2222-222222222222",
      first_name: "Thrallgar",
      last_name: "Doomhammer",
      race: "Orc",
      class_name: "Warrior",
      spec: "Protection",
      faction: "HORDE",
      level: 60,
      item_level: 74,
      realm: "Normal",
      render_url: "https://example.com/render.png",
      avatar_url: null,
      is_primary: true,
      last_synced_at: "2026-11-20T00:00:00.000Z",
      created_at: "2026-11-20T00:00:00.000Z",
    });

    expect(hero).toMatchObject({
      firstName: "Thrallgar",
      lastName: "Doomhammer",
      className: "Warrior",
      itemLevel: 74,
      renderUrl: "https://example.com/render.png",
      isPrimary: true,
    });
  });
});
