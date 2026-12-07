import { describe, expect, it } from "vitest";

import { characterLookupUrl } from "@/lib/eclipse-clipboard";

describe("eclipse clipboard helpers", () => {
  it("builds lookup urls with encoded names", () => {
    expect(characterLookupUrl("Thrall", "Doomhammer", "https://armory.test")).toBe(
      "https://armory.test/lookup?first=Thrall&last=Doomhammer",
    );
    expect(characterLookupUrl("Two Words", "Last", "https://x")).toBe(
      "https://x/lookup?first=Two%20Words&last=Last",
    );
  });
});
