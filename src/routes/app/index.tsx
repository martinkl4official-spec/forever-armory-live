import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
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
  Star,
  UserRound,
} from "lucide-react";
import { AppShell } from "@/components/eclipse/AppShell";
import { loadEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
import { listMyGearSets } from "@/lib/intelligence.functions";
import type { Hero } from "@/lib/journey-types";
import { guardJourney } from "@/lib/journey-guard";
import { getSocialSnapshot } from "@/lib/social.functions";

export const Route = createFileRoute("/app/")({
  validateSearch: z.object({ hero: z.string().optional().catch(undefined) }),
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Home — Forever Armory" }] }),
  component: Home,
});

function Home() {
  const { journey } = Route.useRouteContext();
  const { hero: heroId } = Route.useSearch();
  const navigate = Route.useNavigate();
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
  const roster = heroes.data ?? [];
  const selected =
    roster.find((hero) => hero.id === heroId) ?? roster.find((hero) => hero.isPrimary) ?? roster[0];

  function selectHero(hero: Hero) {
    void navigate({ search: { hero: hero.id }, replace: true, resetScroll: false });
  }
  const sets = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => listGearSets(),
    staleTime: 60_000,
    enabled: Boolean(selected),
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
    .filter((set) => !set.heroId || set.heroId === selected?.id)
    .map((set) => ({ id: set.id, name: set.name, items: Object.values(set.slots) }))
    .find((set) => set.items.some((item) => !item.obtained));

  return (
    <AppShell profile={journey.profile} active="home" wide socialBadge={pending}>
      <div className="armory-home" data-compact={settings.compact || undefined}>
        <header className="workspace-heading home-camp-heading">
          <h1>Choose your hero</h1>
          <Link className="home-camp-add" to="/onboarding/hero">
            <Plus size={16} aria-hidden /> Add hero
          </Link>
        </header>
        {selected ? (
          <div className="home-camp-layout">
            <HeroCamp roster={roster} selected={selected} onSelect={selectHero} />
            <section className="home-camp-roster" aria-labelledby="home-roster-heading">
              <h2 id="home-roster-heading">
                Your roster <span>{roster.length}</span>
              </h2>
              <ul>
                {roster.map((hero) => (
                  <li key={hero.id}>
                    <button
                      type="button"
                      aria-pressed={hero.id === selected.id}
                      onClick={() => selectHero(hero)}
                    >
                      <HeroArt hero={hero} avatar />
                      <span className="home-roster-details">
                        <strong>
                          {hero.firstName} {hero.lastName}
                        </strong>
                        <small>{heroDetails(hero)}</small>
                      </span>
                      {hero.isPrimary && <Star size={15} aria-label="Primary hero" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <section className="home-camp-empty">
            {heroes.isPending ? (
              <p role="status">Loading your roster…</p>
            ) : heroes.isError ? (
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
            ) : (
              <>
                <h2>Add your first hero</h2>
                <Link to="/onboarding/hero" className="home-feature-action">
                  Find a character <ArrowRight size={17} aria-hidden />
                </Link>
              </>
            )}
          </section>
        )}

        {(selected || pending > 0) && (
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
            {selected && target && (
              <Link to="/app/intelligence" search={{ tab: "builds", hero: selected.id }}>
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
            {selected && (
              <Link to="/app/heroes" search={{ hero: selected.id, view: "journey" }}>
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
          </nav>
        )}
      </div>
    </AppShell>
  );
}

function heroDetails(hero: Hero) {
  return [hero.level != null && `Level ${hero.level}`, hero.race, hero.className]
    .filter(Boolean)
    .join(" · ");
}

function HeroArt({ hero, avatar = false }: { hero: Hero; avatar?: boolean }) {
  const preferred = avatar ? hero.avatarUrl : hero.renderUrl;
  const fallback = avatar || hero.avatarUrl === preferred ? null : hero.avatarUrl;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [failedFallback, setFailedFallback] = useState<string | null>(null);
  const full = !avatar && preferred && failedUrl !== preferred;
  const image =
    preferred && failedUrl !== preferred
      ? preferred
      : fallback && failedFallback !== fallback
        ? fallback
        : null;

  return (
    <span
      className={avatar ? "home-roster-avatar" : "home-camp-art"}
      data-full={Boolean(full)}
      aria-hidden="true"
    >
      {image ? (
        <img
          key={image}
          alt=""
          src={image}
          draggable={false}
          decoding="async"
          loading={avatar ? "lazy" : undefined}
          onError={() => (image === preferred ? setFailedUrl(image) : setFailedFallback(image))}
        />
      ) : (
        <UserRound />
      )}
    </span>
  );
}

function HeroCamp({
  roster,
  selected,
  onSelect,
}: {
  roster: Hero[];
  selected: Hero;
  onSelect: (hero: Hero) => void;
}) {
  const index = roster.indexOf(selected);
  const previous = roster.length > 1 ? roster[(index + roster.length - 1) % roster.length] : null;
  const next = roster.length > 2 ? roster[(index + 1) % roster.length] : null;
  const lineup = [
    { hero: previous, position: "left" },
    { hero: selected, position: "center" },
    { hero: next, position: "right" },
  ];
  return (
    <section className="home-camp" aria-label="Hero campsite">
      <div className="home-camp-lineup" role="group" aria-label="Heroes at camp">
        {lineup.map(
          ({ hero, position }) =>
            hero && (
              <button
                type="button"
                key={hero.id}
                data-position={position}
                aria-label={`Select ${hero.firstName} ${hero.lastName}`}
                aria-pressed={hero.id === selected.id}
                onClick={() => onSelect(hero)}
              >
                <HeroArt hero={hero} />
                <span className="home-camp-name">{hero.firstName}</span>
              </button>
            ),
        )}
      </div>
      <div className="home-camp-selection">
        <div aria-live="polite">
          <h2>
            {selected.firstName} {selected.lastName}
          </h2>
          <p>{[heroDetails(selected), selected.realm].filter(Boolean).join(" · ")}</p>
          <p>
            <Link to="/app/learning" search={{ hero: selected.id }}>
              Learning Room
            </Link>
            <Link to="/app/map" search={{ hero: selected.id }} viewTransition>
              Map Table
            </Link>
          </p>
        </div>
        <Link
          to="/app/heroes"
          search={{ hero: selected.id, view: "armory" }}
          className="home-feature-action"
        >
          Open Armory <ArrowRight size={17} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
