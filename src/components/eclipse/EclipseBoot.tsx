import { useEffect } from "react";

import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";

/** Applies stored Eclipse preferences once on the client. */
export function EclipseBoot() {
  useEffect(() => {
    const s = loadEclipseSettings();
    saveEclipseSettings(s);
  }, []);
  return null;
}
