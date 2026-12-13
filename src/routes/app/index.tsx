import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Flag,
  Mail,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import { AppShell } from "@/components/eclipse/AppShell";
import { loadEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
import { listMyGearSets } from "@/lib/intelligence.functions";
import { guardJourney } from "@/lib/journey-guard";
import { getSocialSnapshot } from "@/lib/social.functions";

export const Route = createFileRoute("/app/")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Home — Forever Armory" }] }),
  component: Home,
});

function Home() {
  const { journey } = Route.useRouteContext();
  const listHeroes = useServerFn(listMyHeroes);
  const listGearSets = useServerFn(listMyGearSets);
  const loadSocial = useServerFn(getSocialSnapshot);
  const [settings, setSettings] = useState({ compact: false, hideShortcuts: false });
  useEffect(() => {
    const saved = loadEclipseSettings();
    setSettings({
      compact: saved.compactHome || saved.density === "compact",
      hideShortcuts: saved.hideFab,
    });
  }, []);

  const heroes = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => listHeroes(),
    staleTime: 30_000,
  });
  const primary = heroes.data?.find((hero) => hero.isPrimary) ?? heroes.data?.[0];
  const sets = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => listGearSets(),
    staleTime: 60_000,
    enabled: Boolean(primary),
  });
  const social = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 15_000,
  });
  const pending =
    (social.data?.requests.filter((request) => request.direction === "incoming").length ?? 0) +
    (social.data?.incomingInvites.length ?? 0);
  const target = sets.data?.sets
    .filter((set) => !set.heroId || set.heroId === primary?.id)
    .map((set) => ({ id: set.id, name: set.name, items: Object.values(set.slots) }))
    .find((set) => set.items.some((item) => !item.obtained));

  return (
    <AppShell profile={journey.profile} active="home" wide socialBadge={pending}>
      <div className="armory-home" data-compact={settings.compact || undefined}>
        <header className="workspace-heading">
          <h1>Home</h1>
        </header>
        <section className="home-feature" aria-label="Primary hero">
          <img
            className="home-feature-landscape"
            src="/art/armory-pass.webp"
            alt=""
            fetchPriority="high"
          />
          {primary?.renderUrl && (
            <img
              className="home-feature-portrait"
              src={primary.renderUrl}
              alt=""
              decoding="async"
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          )}
          <div className="home-feature-copy">
            {heroes.isPending ? (
              <p role="status">Loading your hero…</p>
            ) : heroes.isError && !heroes.data ? (
              <>
                <h2>Roster unavailable</h2>
                <button
                  className="home-feature-action"
                  type="button"
                  onClick={() => void heroes.refetch()}
                >
                  Try again
                </button>
              </>
            ) : primary ? (
              <>
                <span className="home-hero-avatar" aria-hidden="true">
                  {primary.firstName.slice(0, 1)}
                  {primary.lastName.slice(0, 1)}
                  {primary.avatarUrl && (
                    <img
                      src={primary.avatarUrl}
                      alt=""
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  )}
                </span>
                <p className="workspace-label">Primary hero</p>
                <h2>
                  {primary.firstName} {primary.lastName}
                </h2>
                <p>
                  {[
                    primary.level != null && `Level ${primary.level}`,
                    primary.race,
                    primary.className,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <Link
                  to="/app/heroes"
                  search={{ hero: primary.id }}
                  className="home-feature-action"
                >
                  Open armory <ArrowRight size={17} aria-hidden />
                </Link>
              </>
            ) : (
              <>
                <h2>Add your first hero</h2>
                <Link to="/onboarding/hero" className="home-feature-action">
                  Find a character <ArrowRight size={17} aria-hidden />
                </Link>
              </>
            )}
          </div>
        </section>

        {(primary || pending > 0) && (
          <section className="home-next" aria-labelledby="home-next-heading">
            <h2 id="home-next-heading">Continue</h2>
            {pending > 0 && (
              <Link to="/app/social" search={{ section: "invitations" }}>
                <Mail size={18} aria-hidden />
                <span>
                  {pending} pending {pending === 1 ? "invitation" : "invitations"}
                </span>
                <ChevronRight size={16} aria-hidden />
              </Link>
            )}
            {primary && target && (
              <Link to="/app/intelligence" search={{ tab: "builds", hero: primary.id }}>
                <Shield size={18} aria-hidden />
                <span>
                  {target.name}
                  <small>
                    {target.items.filter((item) => item.obtained).length} of {target.items.length}{" "}
                    items collected
                  </small>
                </span>
                <ChevronRight size={16} aria-hidden />
              </Link>
            )}
            {primary && (
              <Link to="/app/heroes" search={{ hero: primary.id, view: "journey" }}>
                <Flag size={18} aria-hidden />
                <span>Hero journey</span>
                <ChevronRight size={16} aria-hidden />
              </Link>
            )}
          </section>
        )}

        {!settings.hideShortcuts && (
          <nav className="home-shortcuts" aria-label="Home shortcuts">
            <Link to="/lookup">
              <Search size={16} aria-hidden />
              Character lookup
              <ArrowDownRight size={14} aria-hidden />
            </Link>
            <Link to="/app/intelligence" search={{ tab: "items" }}>
              <BookOpen size={16} aria-hidden />
              Item explorer
              <ArrowDownRight size={14} aria-hidden />
            </Link>
            <Link to="/onboarding/hero">
              <Plus size={16} aria-hidden />
              Add hero
              <ArrowDownRight size={14} aria-hidden />
            </Link>
          </nav>
        )}
      </div>
    </AppShell>
  );
}
