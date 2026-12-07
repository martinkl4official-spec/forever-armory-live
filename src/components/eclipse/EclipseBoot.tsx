import { useEffect } from "react";

import { CommandPalette } from "@/components/eclipse/CommandPalette";
import { KeyboardHints } from "@/components/eclipse/KeyboardHints";
import { NavChords } from "@/components/eclipse/NavChords";
import { ScrollToTop } from "@/components/eclipse/ScrollToTop";
import { WhatsNew } from "@/components/eclipse/WhatsNew";
import { applyEclipseDom, loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";

/** Applies stored Eclipse preferences once on the client + global desktop chords. */
export function EclipseBoot() {
  useEffect(() => {
    const s = loadEclipseSettings();
    saveEclipseSettings(s);
    applyEclipseDom(s);
  }, []);
  return (
    <>
      <ScrollToTop />
      <KeyboardHints />
      <NavChords />
      <CommandPalette />
      <WhatsNew />
    </>
  );
}
