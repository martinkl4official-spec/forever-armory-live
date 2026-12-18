import { persistVisualQuality, resolveVisualQuality, type VisualQuality } from "@/lib/ascension";

const REDUCE_MOTION_KEY = "fa-eclipse-reduce-motion";
const COMPACT_HOME_KEY = "fa-eclipse-compact-home";
const DENSITY_KEY = "fa-eclipse-density";
const ACCENT_KEY = "fa-eclipse-accent";
const FOCUS_MODE_KEY = "fa-eclipse-focus-mode";
const THEME_KEY = "fa-eclipse-theme";
const HIDE_FAB_KEY = "fa-eclipse-hide-fab";

export type EclipseDensity = "comfortable" | "compact";
export type EclipseAccent = "gold" | "ember" | "frost" | "verdant" | "violet" | "crimson";

export type EclipseSettings = {
  theme: "dark" | "light";
  visualQuality: VisualQuality;
  preferReducedMotion: boolean;
  compactHome: boolean;
  density: EclipseDensity;
  accent: EclipseAccent;
  focusMode: boolean;
  hideFab: boolean;
};

export const DEFAULT_ECLIPSE_SETTINGS: EclipseSettings = {
  theme: "dark",
  visualQuality: "medium",
  preferReducedMotion: false,
  compactHome: false,
  density: "comfortable",
  accent: "gold",
  focusMode: false,
  hideFab: false,
};

const ACCENT_CSS: Record<EclipseAccent, string> = {
  gold: "",
  ember: "oklch(0.72 0.16 45)",
  frost: "oklch(0.78 0.09 230)",
  verdant: "oklch(0.74 0.12 145)",
  violet: "oklch(0.73 0.14 295)",
  crimson: "oklch(0.65 0.20 20)",
};

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function readDensity(): EclipseDensity {
  try {
    const v = window.localStorage.getItem(DENSITY_KEY);
    return v === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable";
  }
}

function readAccent(): EclipseAccent {
  try {
    const v = window.localStorage.getItem(ACCENT_KEY);
    if (
      v === "ember" ||
      v === "frost" ||
      v === "verdant" ||
      v === "gold" ||
      v === "violet" ||
      v === "crimson"
    )
      return v;
  } catch {
    /* private mode */
  }
  return "gold";
}

function readTheme(): EclipseSettings["theme"] {
  try {
    return window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function loadEclipseSettings(): EclipseSettings {
  if (typeof window === "undefined") {
    return { ...DEFAULT_ECLIPSE_SETTINGS };
  }
  return {
    theme: readTheme(),
    visualQuality: resolveVisualQuality(),
    preferReducedMotion: readFlag(REDUCE_MOTION_KEY),
    compactHome: readFlag(COMPACT_HOME_KEY),
    density: readDensity(),
    accent: readAccent(),
    focusMode: readFlag(FOCUS_MODE_KEY),
    hideFab: readFlag(HIDE_FAB_KEY),
  };
}

export function applyEclipseDom(settings: EclipseSettings) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.dataset["eclipseTheme"] = settings.theme;
  root.dataset["eclipseMotion"] = settings.preferReducedMotion ? "reduce" : "normal";
  root.dataset["visualQuality"] = settings.visualQuality;
  root.dataset["eclipseDensity"] = settings.density;
  root.dataset["eclipseAccent"] = settings.accent;
  root.dataset["eclipseFocus"] = settings.focusMode ? "on" : "off";
  root.dataset["eclipseFab"] = settings.hideFab ? "hidden" : "shown";

  const accent = ACCENT_CSS[settings.accent];
  const themeAccent =
    settings.theme === "light" && accent ? `color-mix(in srgb, ${accent} 52%, #2c2016)` : accent;
  if (themeAccent) {
    root.style.setProperty("--primary", themeAccent);
    root.style.setProperty("--ring", themeAccent);
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--ring");
  }
}

export function saveEclipseSettings(next: Partial<EclipseSettings>): EclipseSettings {
  const current = loadEclipseSettings();
  const merged: EclipseSettings = {
    theme: next.theme ?? current.theme,
    visualQuality: next.visualQuality ?? current.visualQuality,
    preferReducedMotion: next.preferReducedMotion ?? current.preferReducedMotion,
    compactHome: next.compactHome ?? current.compactHome,
    density: next.density ?? current.density,
    accent: next.accent ?? current.accent,
    focusMode: next.focusMode ?? current.focusMode,
    hideFab: next.hideFab ?? current.hideFab,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_KEY, merged.theme);
      persistVisualQuality(merged.visualQuality);
      window.localStorage.setItem(REDUCE_MOTION_KEY, merged.preferReducedMotion ? "1" : "0");
      window.localStorage.setItem(COMPACT_HOME_KEY, merged.compactHome ? "1" : "0");
      window.localStorage.setItem(DENSITY_KEY, merged.density);
      window.localStorage.setItem(ACCENT_KEY, merged.accent);
      window.localStorage.setItem(FOCUS_MODE_KEY, merged.focusMode ? "1" : "0");
      window.localStorage.setItem(HIDE_FAB_KEY, merged.hideFab ? "1" : "0");
    } catch {
      /* ignore */
    }
    applyEclipseDom(merged);
  }
  return merged;
}
