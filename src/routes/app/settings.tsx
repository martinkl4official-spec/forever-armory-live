import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/eclipse/AppShell";
import { Button } from "@/components/ui/button";
import type { VisualQuality } from "@/lib/ascension";
import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";
import { guardJourney } from "@/lib/journey-guard";

export const Route = createFileRoute("/app/settings")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Settings — Forever Armory" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { journey } = Route.useRouteContext();
  const [quality, setQuality] = useState<VisualQuality>("medium");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [compactHome, setCompactHome] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadEclipseSettings();
    setQuality(s.visualQuality);
    setReduceMotion(s.preferReducedMotion);
    setCompactHome(s.compactHome);
  }, []);

  function persist(next?: {
    visualQuality?: VisualQuality;
    preferReducedMotion?: boolean;
    compactHome?: boolean;
  }) {
    saveEclipseSettings({
      visualQuality: next?.visualQuality ?? quality,
      preferReducedMotion: next?.preferReducedMotion ?? reduceMotion,
      compactHome: next?.compactHome ?? compactHome,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  }

  return (
    <AppShell profile={journey.profile} active="home">
      <header className="mb-5">
        <p className="eclipse-kicker">Eclipse</p>
        <h1 className="eclipse-title">Settings</h1>
        <p className="eclipse-sub">Tune motion, visual budget, and Home density. Stored on this device.</p>
      </header>

      <div className="eclipse-settings-grid">
        <section className="eclipse-panel space-y-3">
          <p className="eclipse-kicker">Visual quality</p>
          <div className="flex flex-wrap gap-2">
            {(["high", "medium", "low"] as VisualQuality[]).map((q) => (
              <Button
                key={q}
                type="button"
                size="sm"
                variant={quality === q ? "default" : "secondary"}
                onClick={() => {
                  setQuality(q);
                  persist({ visualQuality: q });
                }}
              >
                {q}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            High keeps atmosphere; Low respects battery and reduced effects.
          </p>
        </section>

        <div className="eclipse-toggle-row">
          <div>
            <p className="text-sm font-semibold text-foreground">Prefer reduced motion</p>
            <p className="text-xs text-muted-foreground">Disables decorative pulsing and softens transitions.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reduceMotion}
            className={`pressable relative h-7 w-12 rounded-full border border-border/60 transition-colors ${
              reduceMotion ? "bg-primary" : "bg-background"
            }`}
            onClick={() => {
              const next = !reduceMotion;
              setReduceMotion(next);
              persist({ preferReducedMotion: next });
            }}
          >
            <span
              className={`absolute top-0.5 size-5 rounded-full bg-foreground transition-transform ${
                reduceMotion ? "translate-x-6" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        <div className="eclipse-toggle-row">
          <div>
            <p className="text-sm font-semibold text-foreground">Compact Home</p>
            <p className="text-xs text-muted-foreground">Tighter command-center spacing on Home.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={compactHome}
            className={`pressable relative h-7 w-12 rounded-full border border-border/60 transition-colors ${
              compactHome ? "bg-primary" : "bg-background"
            }`}
            onClick={() => {
              const next = !compactHome;
              setCompactHome(next);
              persist({ compactHome: next });
            }}
          >
            <span
              className={`absolute top-0.5 size-5 rounded-full bg-foreground transition-transform ${
                nextTranslate(compactHome)
              }`}
            />
          </button>
        </div>

        {saved && <p className="text-sm text-primary">Saved on this device.</p>}

        <section className="eclipse-panel space-y-2">
          <p className="eclipse-kicker">Install</p>
          <p className="text-sm text-muted-foreground">
            Forever Armory is a PWA. On supported phones, use your browser&apos;s Add to Home Screen /
            Install app action. iOS users see an install hint on Home when relevant.
          </p>
        </section>

        <section className="eclipse-panel space-y-2">
          <p className="eclipse-kicker">About Eclipse</p>
          <p className="text-sm text-muted-foreground">
            Forever Armory Eclipse redesigns the full companion experience while keeping Blizzard Forever
            data, Supabase auth, and Intelligence providers provenance-first. ForeverDB stays offline until
            configured.
          </p>
        </section>
      </div>
    </AppShell>
  );
}

function nextTranslate(on: boolean) {
  return on ? "translate-x-6" : "translate-x-0.5";
}
