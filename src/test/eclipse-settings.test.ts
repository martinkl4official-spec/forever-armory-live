import { afterEach, describe, expect, it } from "vitest";

import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";

describe("eclipse settings", () => {
  afterEach(() => {
    for (const key of [
      "fa-eclipse-reduce-motion",
      "fa-eclipse-compact-home",
      "fa-eclipse-density",
      "fa-eclipse-accent",
      "fa-eclipse-focus-mode",
      "fa-eclipse-hide-fab",
    ]) {
      window.localStorage.removeItem(key);
    }
  });

  it("persists accent density focus and fab prefs", () => {
    const saved = saveEclipseSettings({
      accent: "frost",
      density: "compact",
      focusMode: true,
      hideFab: true,
    });
    expect(saved.accent).toBe("frost");
    expect(saved.density).toBe("compact");
    expect(saved.focusMode).toBe(true);
    expect(saved.hideFab).toBe(true);
    expect(loadEclipseSettings().accent).toBe("frost");
    expect(document.documentElement.dataset["eclipseAccent"]).toBe("frost");
    expect(document.documentElement.dataset["eclipseFocus"]).toBe("on");
  });
});
