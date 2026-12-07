import {
  persistVisualQuality,
  resolveVisualQuality,
  type VisualQuality,
} from "@/lib/ascension";

const REDUCE_MOTION_KEY = "fa-eclipse-reduce-motion";
const COMPACT_HOME_KEY = "fa-eclipse-compact-home";

export type EclipseSettings = {
  visualQuality: VisualQuality;
  preferReducedMotion: boolean;
  compactHome: boolean;
};

export function loadEclipseSettings(): EclipseSettings {
  if (typeof window === "undefined") {
    return { visualQuality: "medium", preferReducedMotion: false, compactHome: false };
  }
  let preferReducedMotion = false;
  let compactHome = false;
  try {
    preferReducedMotion = window.localStorage.getItem(REDUCE_MOTION_KEY) === "1";
    compactHome = window.localStorage.getItem(COMPACT_HOME_KEY) === "1";
  } catch {
    /* private mode */
  }
  return {
    visualQuality: resolveVisualQuality(),
    preferReducedMotion,
    compactHome,
  };
}

export function saveEclipseSettings(next: Partial<EclipseSettings>): EclipseSettings {
  const current = loadEclipseSettings();
  const merged: EclipseSettings = {
    visualQuality: next.visualQuality ?? current.visualQuality,
    preferReducedMotion: next.preferReducedMotion ?? current.preferReducedMotion,
    compactHome: next.compactHome ?? current.compactHome,
  };
  if (typeof window !== "undefined") {
    try {
      persistVisualQuality(merged.visualQuality);
      window.localStorage.setItem(REDUCE_MOTION_KEY, merged.preferReducedMotion ? "1" : "0");
      window.localStorage.setItem(COMPACT_HOME_KEY, merged.compactHome ? "1" : "0");
      document.documentElement.dataset["eclipseMotion"] = merged.preferReducedMotion
        ? "reduce"
        : "normal";
      document.documentElement.dataset["visualQuality"] = merged.visualQuality;
    } catch {
      /* ignore */
    }
  }
  return merged;
}
