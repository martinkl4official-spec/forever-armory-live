import { useEffect } from "react";

import { KeyboardHints } from "@/components/eclipse/KeyboardHints";
import { NavChords } from "@/components/eclipse/NavChords";
import { WhatsNew } from "@/components/eclipse/WhatsNew";
import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";

/** Applies stored Eclipse preferences once on the client + global desktop chords. */
export function EclipseBoot() {
  useEffect(() => {
    const s = loadEclipseSettings();
    saveEclipseSettings(s);
  }, []);
  return (
    <>
      <KeyboardHints />
      <NavChords />
      <WhatsNew />
    </>
  );
}
