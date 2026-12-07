import { useEffect } from "react";

import { CommandPalette } from "@/components/eclipse/CommandPalette";
import { KeyboardHints } from "@/components/eclipse/KeyboardHints";
import { NavChords } from "@/components/eclipse/NavChords";
import { RouteMemory } from "@/components/eclipse/RouteMemory";
import { ScrollToTop } from "@/components/eclipse/ScrollToTop";
import { WhatsNew } from "@/components/eclipse/WhatsNew";
import { applyEclipseDom, loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";

/** Applies stored Eclipse preferences once on the client + global desktop chords. */
export function EclipseBoot() {
  useEffect(() => {
    const s = loadEclipseSettings();
    saveEclipseSettings(s);
    applyEclipseDom(s);

    function onStorage(e: StorageEvent) {
      if (!e.key || !e.key.startsWith("fa-eclipse-")) return;
      applyEclipseDom(loadEclipseSettings());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return (
    <>
      <RouteMemory />
      <ScrollToTop />
      <KeyboardHints />
      <NavChords />
      <CommandPalette />
      <WhatsNew />
    </>
  );
}
