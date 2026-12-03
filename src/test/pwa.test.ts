import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("PWA packaging", () => {
  it("ships a standalone web manifest with icons", () => {
    const manifest = JSON.parse(
      readFileSync(resolve("public/manifest.webmanifest"), "utf8"),
    ) as {
      display: string;
      start_url: string;
      icons: Array<{ src: string }>;
    };

    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/app");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the service worker network-first for navigations", () => {
    const sw = readFileSync(resolve("public/sw.js"), "utf8");
    expect(sw).toContain("networkFirstNavigation");
    expect(sw).toContain("shouldBypass");
    expect(sw).toContain("/_server");
  });
});
