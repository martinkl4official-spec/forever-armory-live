/** Forever Armory Ascension — visual quality + motion helpers. */

export type VisualQuality = "high" | "medium" | "low";

const QUALITY_STORAGE_KEY = "fa-visual-quality";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isCoarsePointer(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

function saveDataEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!connection?.saveData;
}

/** Resolve decorative effect budget. Explicit override wins; otherwise device heuristics. */
export function resolveVisualQuality(override?: VisualQuality | null): VisualQuality {
  if (override) return override;
  if (typeof window === "undefined") return "medium";
  try {
    const stored = window.localStorage.getItem(QUALITY_STORAGE_KEY) as VisualQuality | null;
    if (stored === "high" || stored === "medium" || stored === "low") return stored;
  } catch {
    /* private mode */
  }
  if (prefersReducedMotion() || saveDataEnabled()) return "low";
  if (isCoarsePointer()) return "medium";
  return "high";
}

export function persistVisualQuality(quality: VisualQuality) {
  try {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, quality);
  } catch {
    /* ignore */
  }
}

export function shouldAnimateAtmosphere(quality: VisualQuality = resolveVisualQuality()): boolean {
  return quality !== "low" && !prefersReducedMotion();
}

export function shouldShowParticles(quality: VisualQuality = resolveVisualQuality()): boolean {
  return quality === "high" && !prefersReducedMotion();
}

/** Class-keyed lighting for CSS custom properties (matches styles.css selectors). */
export function classLightKey(className: string | null | undefined): string {
  return (className ?? "").trim().toLowerCase();
}
