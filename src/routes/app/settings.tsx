import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/eclipse/AppShell";
import { DesktopChordHint } from "@/components/eclipse/DesktopChordHint";
import { SoftDivider } from "@/components/eclipse/SoftDivider";
import { SectionHeader } from "@/components/eclipse/SectionHeader";
import { SurfaceCard } from "@/components/eclipse/SurfaceCard";
import { Button } from "@/components/ui/button";
import type { VisualQuality } from "@/lib/ascension";
import { clearDismissedTips } from "@/lib/eclipse-dismissed-tips";
import { qualityLabel } from "@/lib/eclipse-quality-label";
import {
  loadEclipseSettings,
  saveEclipseSettings,
  type EclipseAccent,
  type EclipseDensity,
} from "@/lib/eclipse-settings";
import { guardJourney } from "@/lib/journey-guard";

export const Route = createFileRoute("/app/settings")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Settings — Forever Armory Eclipse" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { journey } = Route.useRouteContext();
  const [quality, setQuality] = useState<VisualQuality>("medium");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [compactHome, setCompactHome] = useState(false);
  const [density, setDensity] = useState<EclipseDensity>("comfortable");
  const [accent, setAccent] = useState<EclipseAccent>("gold");
  const [focusMode, setFocusMode] = useState(false);
  const [hideFab, setHideFab] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadEclipseSettings();
    setQuality(s.visualQuality);
    setReduceMotion(s.preferReducedMotion);
    setCompactHome(s.compactHome);
    setDensity(s.density);
    setAccent(s.accent);
    setFocusMode(s.focusMode);
    setHideFab(s.hideFab);
  }, []);

  function persist(next?: Partial<{
    visualQuality: VisualQuality;
    preferReducedMotion: boolean;
    compactHome: boolean;
    density: EclipseDensity;
    accent: EclipseAccent;
    focusMode: boolean;
    hideFab: boolean;
  }>) {
    saveEclipseSettings({
      visualQuality: next?.visualQuality ?? quality,
      preferReducedMotion: next?.preferReducedMotion ?? reduceMotion,
      compactHome: next?.compactHome ?? compactHome,
      density: next?.density ?? density,
      accent: next?.accent ?? accent,
      focusMode: next?.focusMode ?? focusMode,
      hideFab: next?.hideFab ?? hideFab,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  }

  return (
    <AppShell profile={journey.profile} active="home">
      <SectionHeader
        kicker="Eclipse"
        title="Settings"
        subtitle="Motion, density, accent, focus mode, and Home chrome. Stored on this device."
      />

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
                {qualityLabel(q)}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            High keeps atmosphere; Low respects battery and reduced effects.
          </p>
        </section>

        <section className="eclipse-panel space-y-3">
          <p className="eclipse-kicker">Accent</p>
          <div className="flex flex-wrap gap-2">
            {(["gold", "ember", "frost", "verdant", "violet", "crimson"] as EclipseAccent[]).map((a) => {
              const labels: Record<EclipseAccent, string> = {
                gold: "Gold ✦",
                ember: "Ember 🔥",
                frost: "Frost ❄",
                verdant: "Verdant 🌿",
                violet: "Violet 💜",
                crimson: "Crimson 🔴",
              };
              return (
                <Button
                  key={a}
                  type="button"
                  size="sm"
                  variant={accent === a ? "default" : "secondary"}
                  onClick={() => {
                    setAccent(a);
                    persist({ accent: a });
                  }}
                >
                  {labels[a]}
                </Button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Gold is the Eclipse default. Accents retint primary chrome only — never invents game data.
          </p>
        </section>

        <section className="eclipse-panel space-y-3">
          <p className="eclipse-kicker">Density</p>
          <div className="flex flex-wrap gap-2">
            {(["comfortable", "compact"] as EclipseDensity[]).map((d) => (
              <Button
                key={d}
                type="button"
                size="sm"
                variant={density === d ? "default" : "secondary"}
                onClick={() => {
                  setDensity(d);
                  persist({ density: d });
                }}
              >
                {d}
              </Button>
            ))}
          </div>
        </section>

        <ToggleRow
          title="Prefer reduced motion"
          detail="Disables decorative pulsing and softens transitions."
          on={reduceMotion}
          onToggle={() => {
            const next = !reduceMotion;
            setReduceMotion(next);
            persist({ preferReducedMotion: next });
          }}
        />

        <ToggleRow
          title="Compact Home"
          detail="Tighter command-center spacing on Home."
          on={compactHome}
          onToggle={() => {
            const next = !compactHome;
            setCompactHome(next);
            persist({ compactHome: next });
          }}
        />

        <ToggleRow
          title="Intelligence focus mode"
          detail="Dims decorative chrome on Intelligence so talents and gear stay front."
          on={focusMode}
          onToggle={() => {
            const next = !focusMode;
            setFocusMode(next);
            persist({ focusMode: next });
          }}
        />

        <ToggleRow
          title="Hide quick actions FAB"
          detail="Removes the floating Home action button on this device."
          on={hideFab}
          onToggle={() => {
            const next = !hideFab;
            setHideFab(next);
            persist({ hideFab: next });
          }}
        />

        {saved && <p className="text-sm text-primary">Saved on this device.</p>}

        <section className="eclipse-panel space-y-3">
          <p className="eclipse-kicker">Keyboard Shortcuts</p>
          <p className="text-xs text-muted-foreground mb-2">Desktop only. Press <kbd className="rounded border border-border/60 px-1 font-mono text-xs">?</kbd> anywhere for the full chord sheet.</p>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {[
              ["Ctrl/Cmd + K", "Command palette"],
              ["g h", "Go Home"],
              ["g r", "Go Heroes"],
              ["g i", "Go Intelligence"],
              ["g l", "Lookup (search)"],
              ["g s", "Go Settings"],
              ["?", "Show keyboard chords"],
              ["Esc", "Close / back"],
              ["↑ / ↓", "Navigate lists"],
              ["Enter", "Open / confirm"],
            ].map(([key, desc]) => (
              <div key={key} className="flex items-center gap-2 py-1 border-b border-border/20 last:border-0">
                <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-xs whitespace-nowrap">{key}</kbd>
                <span className="text-xs text-muted-foreground">{desc}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="eclipse-panel space-y-2">
          <p className="eclipse-kicker">Install</p>
          <p className="text-sm text-muted-foreground">
            Forever Armory is a PWA. On supported phones, use your browser&apos;s Add to Home Screen /
            Install app action. iOS users see an install hint on Home when relevant.
          </p>
        </section>

        <SurfaceCard kicker="About Eclipse">
          <p className="text-sm text-muted-foreground">
            Forever Armory Eclipse redesigns the full companion experience while keeping Blizzard Forever
            data, Supabase auth, and Intelligence providers provenance-first. ForeverDB stays offline until
            configured.
          </p>
        </SurfaceCard>

        <section className="eclipse-panel space-y-3">
          <p className="eclipse-kicker">Reset</p>
          <p className="text-xs text-muted-foreground">
            Clears Eclipse device preferences on this browser (pins, notes, and What&apos;s New stay).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuality("medium");
                setReduceMotion(false);
                setCompactHome(false);
                setDensity("comfortable");
                setAccent("gold");
                setFocusMode(false);
                setHideFab(false);
                saveEclipseSettings({
                  visualQuality: "medium",
                  preferReducedMotion: false,
                  compactHome: false,
                  density: "comfortable",
                  accent: "gold",
                  focusMode: false,
                  hideFab: false,
                });
                setSaved(true);
                window.setTimeout(() => setSaved(false), 1600);
              }}
            >
              Reset Eclipse prefs
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                clearDismissedTips();
                setSaved(true);
                window.setTimeout(() => setSaved(false), 1600);
              }}
            >
              Restore Advisor tips
            </Button>
          </div>
        </section>

        <SoftDivider />
        <DesktopChordHint />
      </div>
    </AppShell>
  );
}

function ToggleRow({
  title,
  detail,
  on,
  onToggle,
}: {
  title: string;
  detail: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="eclipse-toggle-row">
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={`pressable relative h-7 w-12 rounded-full border border-border/60 transition-colors ${
          on ? "bg-primary" : "bg-background"
        }`}
        onClick={onToggle}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-foreground transition-transform ${
            on ? "translate-x-6" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
