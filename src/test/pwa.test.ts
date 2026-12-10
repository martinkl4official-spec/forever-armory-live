import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("PWA packaging", () => {
  it("ships a standalone web manifest with icons", () => {
    const manifest = JSON.parse(readFileSync(resolve("public/manifest.webmanifest"), "utf8")) as {
      display: string;
      start_url: string;
      icons: Array<{ src: string }>;
    };

    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/app");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  });

  it("uses the current install artwork in the worker and the Apple touch link", () => {
    const sw = readFileSync(resolve("public/sw.js"), "utf8");
    const root = readFileSync(resolve("src/routes/__root.tsx"), "utf8");
    for (const [file, size] of [
      ["rebirth-192.png", 192],
      ["rebirth-512.png", 512],
      ["rebirth-maskable.png", 512],
      ["rebirth-apple.png", 180],
    ] as const) {
      const png = readFileSync(resolve("public/icons", file));
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
    }
    expect(sw).toContain("/icons/rebirth-192.png");
    expect(sw).toContain("/icons/rebirth-apple.png");
    expect(root).toContain('href: "/icons/rebirth-apple.png"');
  });

  it("keeps the service worker network-first for navigations", () => {
    const sw = readFileSync(resolve("public/sw.js"), "utf8");
    expect(sw).toContain("networkFirstNavigation");
    expect(sw).toContain("shouldBypass");
    expect(sw).toContain("/_server");
  });
});
