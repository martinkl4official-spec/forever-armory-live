import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Check, Keyboard, SlidersHorizontal } from "lucide-react";
import { z } from "zod";

import { AppShell } from "@/components/eclipse/AppShell";
import { ArmoryMasthead } from "@/components/eclipse/ArmoryMasthead";
import { clearDismissedTips } from "@/lib/eclipse-dismissed-tips";
import { KEYBOARD_SHORTCUTS } from "@/lib/keyboard-shortcuts";
import {
  DEFAULT_ECLIPSE_SETTINGS,
  loadEclipseSettings,
  saveEclipseSettings,
  type EclipseAccent,
  type EclipseSettings,
} from "@/lib/eclipse-settings";
import { getIntelProviders } from "@/lib/intelligence.functions";
import { fdbCheckCatalogFn } from "@/lib/foreverdb.functions";
import { guardJourney } from "@/lib/journey-guard";
import "@/styles/personal-rebirth.css";

const searchSchema = z.object({
  section: z.enum(["appearance", "app", "sources"]).optional().catch(undefined),
});

export const Route = createFileRoute("/app/settings")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Settings — Forever Armory" }] }),
  component: SettingsPage,
});

const sections = [
  { id: "appearance", label: "Appearance", icon: SlidersHorizontal },
  { id: "app", label: "App & shortcuts", icon: Keyboard },
  { id: "sources", label: "Sources", icon: BookOpen },
] as const;

const accentColors: Record<EclipseAccent, string> = {
  gold: "#c9ab72",
  ember: "#df855b",
  frost: "#84bdda",
  verdant: "#85b78b",
  violet: "#b798d0",
  crimson: "#d6737c",
};

function SettingsPage() {
  const { journey } = Route.useRouteContext();
  const section = Route.useSearch().section ?? "appearance";
  const [settings, setSettings] = useState(DEFAULT_ECLIPSE_SETTINGS);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setSettings(loadEclipseSettings());
  }, []);

  function update(patch: Partial<EclipseSettings>, message = "Preferences saved on this device.") {
    setSettings(saveEclipseSettings(patch));
    setNotice(message);
  }

  function changeTheme(dark: boolean, event: MouseEvent<HTMLButtonElement>) {
    const patch = { theme: dark ? "dark" : "light" } as const;
    const root = document.documentElement;
    if (
      settings.preferReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof document.startViewTransition !== "function" ||
      root.dataset["themeWipe"] === "active"
    ) {
      update(patch);
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--theme-wipe-x", `${x}px`);
    root.style.setProperty("--theme-wipe-y", `${y}px`);
    root.style.setProperty("--theme-wipe-radius", `${radius}px`);
    root.dataset["themeWipe"] = "active";
    const transition = document.startViewTransition(() => flushSync(() => update(patch)));
    void transition.finished
      .catch(() => {})
      .finally(() => {
        delete root.dataset["themeWipe"];
      });
  }

  return (
    <AppShell profile={journey.profile} active="settings" wide>
      <div className="personal-page">
        <ArmoryMasthead title="Settings" icon={SlidersHorizontal} scene="hearth" />
        <div className="personal-settings-layout">
          <nav className="personal-settings-nav" aria-label="Settings categories">
            {sections.map(({ id, label, icon: Icon }) => (
              <Link
                key={id}
                to="/app/settings"
                search={{ section: id }}
                aria-current={section === id ? "page" : undefined}
              >
                <Icon size={17} aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
          <div className="personal-settings-content">
            {section === "appearance" && (
              <>
                <h2 className="personal-section-title">Appearance</h2>
                <section className="preference-group" aria-labelledby="pref-theme">
                  <h3 id="pref-theme">Theme &amp; motion</h3>
                  <Toggle
                    label="Dark mode"
                    detail="Switch between the dark lodge and light parchment palettes."
                    checked={settings.theme === "dark"}
                    onChange={changeTheme}
                  />
                  <Toggle
                    label="Reduce motion"
                    detail="Soften transitions and turn off decorative animation."
                    checked={settings.preferReducedMotion}
                    onChange={(v) => update({ preferReducedMotion: v })}
                  />
                </section>
                <section className="preference-group" aria-labelledby="pref-display">
                  <h3 id="pref-display">Display</h3>
                  <Setting label="Visual quality">
                    <select
                      aria-label="Visual quality"
                      value={settings.visualQuality}
                      onChange={(e) =>
                        update({
                          visualQuality: e.target.value as EclipseSettings["visualQuality"],
                        })
                      }
                    >
                      <option value="high">High</option>
                      <option value="medium">Balanced</option>
                      <option value="low">Battery saver</option>
                    </select>
                  </Setting>
                  <Setting label="Accent color">
                    <div className="personal-colors" role="radiogroup" aria-label="Accent color">
                      {(Object.keys(accentColors) as EclipseAccent[]).map((color) => (
                        <label className="personal-color" key={color} title={color}>
                          <input
                            type="radio"
                            name="accent"
                            value={color}
                            aria-label={color}
                            checked={settings.accent === color}
                            onChange={() => update({ accent: color })}
                          />
                          <span style={{ "--swatch": accentColors[color] } as CSSProperties}>
                            {settings.accent === color && (
                              <Check size={15} strokeWidth={3} aria-hidden />
                            )}
                          </span>
                        </label>
                      ))}
                    </div>
                  </Setting>
                  <Setting label="Layout density">
                    <select
                      aria-label="Layout density"
                      value={settings.density}
                      onChange={(e) =>
                        update({ density: e.target.value as EclipseSettings["density"] })
                      }
                    >
                      <option value="comfortable">Comfortable</option>
                      <option value="compact">Compact</option>
                    </select>
                  </Setting>
                </section>
                <section className="preference-group" aria-labelledby="pref-workspace">
                  <h3 id="pref-workspace">Workspace</h3>
                  <Toggle
                    label="Compact Home"
                    detail="Use tighter spacing in your personal overview."
                    checked={settings.compactHome}
                    onChange={(v) => update({ compactHome: v })}
                  />
                  <Toggle
                    label="Intelligence focus mode"
                    detail="Dim decorative elements around game tools."
                    checked={settings.focusMode}
                    onChange={(v) => update({ focusMode: v })}
                  />
                  <Toggle
                    label="Home shortcuts"
                    detail="Show quick links on Home."
                    checked={!settings.hideFab}
                    onChange={(v) => update({ hideFab: !v })}
                  />
                </section>
                <div className="personal-setting-actions">
                  <button
                    type="button"
                    className="personal-subtle-button"
                    onClick={() =>
                      update(DEFAULT_ECLIPSE_SETTINGS, "Default preferences restored.")
                    }
                  >
                    Restore defaults
                  </button>
                  <button
                    type="button"
                    className="personal-subtle-button"
                    onClick={() => {
                      clearDismissedTips();
                      setNotice("Dismissed advisor tips restored.");
                    }}
                  >
                    Restore advisor tips
                  </button>
                </div>
              </>
            )}
            {section === "app" && (
              <>
                <h2 className="personal-section-title">App &amp; shortcuts</h2>
                <div className="personal-install">
                  <img width="64" height="64" src="/icons/rebirth-apple.png" alt="" />
                  <div>
                    <h3>Install Forever Armory</h3>
                    <p>
                      On iPhone, open Share in Safari and choose Add to Home Screen. On Android,
                      choose Install app or Add to Home screen in the browser menu.
                    </p>
                  </div>
                </div>
                <h3 className="personal-subtitle">Keyboard shortcuts</h3>
                <dl className="personal-shortcuts">
                  {KEYBOARD_SHORTCUTS.map(({ keys, label }) => (
                    <div key={keys}>
                      <dt>{label}</dt>
                      <dd>
                        <kbd>{keys}</kbd>
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {section === "sources" && <SourceCredits />}
            <p role="status" className="personal-notice">
              {notice}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Setting({
  label,
  detail,
  children,
}: {
  label: string;
  detail?: string;
  children: ReactNode;
}) {
  return (
    <div className="personal-setting">
      <div>
        <h3>{label}</h3>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (value: boolean, event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <Setting label={label} detail={detail}>
      <button
        className="personal-switch"
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        onClick={(event) => onChange(!checked, event)}
      >
        <span aria-hidden />
      </button>
    </Setting>
  );
}

function SourceCredits() {
  const load = useServerFn(getIntelProviders);
  const checkCatalog = useServerFn(fdbCheckCatalogFn);
  const foreverDbCheck = useMutation({ mutationFn: () => checkCatalog() });
  const report = useQuery({
    queryKey: ["intel-providers"],
    queryFn: () => load(),
    staleTime: 300_000,
  });
  return (
    <>
      <h2 className="personal-section-title">Data sources</h2>
      <dl className="personal-sources">
        <div>
          <dt>Blizzard Entertainment</dt>
          <dd>
            World of Warcraft Forever EU character profiles, equipment, specialization data and
            official artwork.
          </dd>
        </div>
        <div>
          <dt>
            <a href="https://foreverdb.net" target="_blank" rel="noreferrer">
              ForeverDB.net
            </a>
          </dt>
          <dd>Item records, best-in-slot rankings and dungeon loot.</dd>
        </div>
        <div>
          <dt>
            <a href="https://talentsforever.com" target="_blank" rel="noreferrer">
              Talents Forever
            </a>
          </dt>
          <dd>
            Talent tree data licensed under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
            .
          </dd>
        </div>
        <div>
          <dt>
            <a href="https://www.wowhead.com/forever/" target="_blank" rel="noreferrer">
              Wowhead
            </a>
          </dt>
          <dd>Item links, game icons and tooltips.</dd>
        </div>
      </dl>
      <details className="personal-details">
        <summary>Provider configuration</summary>
        {report.isPending && <p role="status">Loading configuration…</p>}
        {report.isError && (
          <p role="status">
            Configuration unavailable. <button onClick={() => void report.refetch()}>Retry</button>
          </p>
        )}
        <dl className="personal-shortcuts">
          {report.data?.providers.map((p) => (
            <div key={p.id}>
              <dt>{p.label}</dt>
              <dd>
                {p.status === "available" && (p.id === "blizzard" || p.id === "foreverdb")
                  ? "Configured"
                  : p.status}
              </dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          className="personal-subtle-button"
          onClick={() => foreverDbCheck.mutate()}
          disabled={foreverDbCheck.isPending}
        >
          {foreverDbCheck.isPending ? "Checking ForeverDB…" : "Check ForeverDB connection"}
        </button>
        <p className="mt-1 text-sm text-muted-foreground" role="status">
          {foreverDbCheck.data?.ok
            ? `Connected · Game build ${foreverDbCheck.data.build}`
            : foreverDbCheck.data?.reason}
          {foreverDbCheck.isError ? "Connection check failed. Try again." : ""}
        </p>
      </details>
    </>
  );
}
