import { useEffect, useState, type CSSProperties } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Plus,
  Search,
  Crown,
  UserRound,
  Shield,
  Layers,
  GitFork,
  Compass,
  Swords,
  Flag,
  Globe,
  Target,
  DoorOpen,
} from "lucide-react";
import { AppShell } from "@/components/eclipse/AppShell";
import { resolveHeroArtwork } from "@/lib/hero-artwork";
import { loadEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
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
  const primary = roster.find((hero) => hero.isPrimary);
  const selected = roster.find((hero) => hero.id === heroId) ?? primary ?? roster[0];
  const accountHero = primary ?? selected;

  function selectHero(hero: Hero) {
    void navigate({ search: { hero: hero.id }, replace: true, resetScroll: false });
  }
  const social = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 15_000,
  });
  const pending =
    (social.data?.requests.filter((request) => request.direction === "incoming").length ?? 0) +
    (social.data?.incomingInvites.length ?? 0);
  const shortcuts = !settings.hideShortcuts && (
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
  );

  return (
    <AppShell
      profile={journey.profile}
      active="home"
      className="home-lodge-shell home-armory-shell"
      wide
      socialBadge={pending}
      hero={selected?.id}
      accountPortrait={accountHero && <HeroArt hero={accountHero} avatar />}
    >
      <div className="armory-home home-lodge" data-compact={settings.compact || undefined}>
        <h1 className="sr-only">Home</h1>
        {selected ? (
          <>
            <div className="home-camp-layout">
              <HeroShowcase selected={selected} />
              <section
                className="home-camp-roster"
                id="home-roster"
                tabIndex={-1}
                aria-labelledby="home-roster-heading"
              >
                <div className="home-roster-heading">
                  <h2 id="home-roster-heading">Your Heroes</h2>
                  <Link className="home-camp-add" to="/onboarding/hero">
                    <Plus size={16} aria-hidden /> Add hero
                  </Link>
                </div>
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
                          <small>
                            <Shield size={13} aria-hidden />
                            {[hero.level != null && `Lv. ${hero.level}`, hero.className]
                              .filter(Boolean)
                              .join(" ")}
                          </small>
                        </span>
                        {hero.isPrimary && <Crown size={22} aria-label="Primary hero" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            {!settings.hideShortcuts && <NextSteps hero={selected} />}
            {shortcuts}
          </>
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

        {!selected && shortcuts}
      </div>
    </AppShell>
  );
}

function HeroArt({ hero, avatar = false }: { hero: Hero; avatar?: boolean }) {
  const artwork = avatar ? resolveHeroArtwork(hero) : null;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const candidates = avatar ? [artwork?.avatar, hero.avatarUrl] : [hero.renderUrl, hero.avatarUrl];
  const image = candidates.find((url): url is string => Boolean(url && !failedUrls.includes(url)));

  return (
    <span
      className={avatar ? "home-roster-avatar" : "home-showcase-fallback"}
      data-full={(!avatar && image === hero.renderUrl) || undefined}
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
          data-artwork={image === artwork?.avatar || undefined}
          onError={() => setFailedUrls((urls) => [...urls, image])}
        />
      ) : (
        <UserRound />
      )}
    </span>
  );
}

function HeroShowcase({ selected }: { selected: Hero }) {
  const artwork = resolveHeroArtwork(selected);
  const [loadedArtwork, setLoadedArtwork] = useState<string>();
  const [loadedBackground, setLoadedBackground] = useState<string>();
  const showBackground = artwork !== null && loadedBackground === artwork.background;
  const showArtwork = showBackground && loadedArtwork === artwork.src;

  return (
    <section
      className="home-camp"
      aria-label="Selected hero showcase"
      data-archetype={showArtwork || undefined}
      data-archetype-background={showBackground || undefined}
      style={showArtwork ? ({ "--hero-art-accent": artwork.accent } as CSSProperties) : undefined}
    >
      <div className="home-showcase-art">
        {artwork && (
          <div className="home-archetype-scene" aria-hidden="true">
            <img
              className="home-archetype-background"
              key={artwork.background}
              src={artwork.background}
              alt=""
              decoding="async"
              draggable={false}
              onLoad={() => setLoadedBackground(artwork.background)}
              onError={() => setLoadedBackground(undefined)}
            />
            <img
              className="home-archetype-character"
              key={artwork.src}
              src={artwork.src}
              alt=""
              decoding="async"
              draggable={false}
              onLoad={() => setLoadedArtwork(artwork.src)}
              onError={() => setLoadedArtwork(undefined)}
            />
          </div>
        )}
        {!showArtwork && <HeroArt key={selected.id} hero={selected} />}
        {showArtwork && (
          <span className="home-art-credit" aria-hidden="true">
            Archetype illustration
          </span>
        )}
      </div>
      <div className="home-camp-selection">
        <div className="home-hero-identity" aria-live="polite">
          <Swords className="home-identity-crest" aria-hidden />
          <h2>
            {selected.firstName} {selected.lastName}
          </h2>
          <p className="home-hero-meta">
            <Shield size={23} aria-hidden />
            {[
              selected.level != null && `Level ${selected.level}`,
              selected.race,
              selected.className,
            ]
              .filter(Boolean)
              .map((detail, i) => (
                <span key={i}>{detail}</span>
              ))}
          </p>
          {showArtwork && <p className="sr-only">Archetype illustration</p>}
        </div>
        <dl className="home-hero-stats">
          {(
            [
              ["Item level", selected.itemLevel, Swords],
              ["Level", selected.level, Shield],
              [
                "Faction",
                selected.faction === "ALLIANCE"
                  ? "Alliance"
                  : selected.faction === "HORDE"
                    ? "Horde"
                    : selected.faction === "NEUTRAL"
                      ? "Neutral"
                      : null,
                Flag,
              ],
              ["Realm", selected.realm, Globe],
            ] as const
          ).map(([label, value, Icon]) => (
            <div key={label}>
              <Icon size={24} aria-hidden />
              <dt>{label}</dt>
              <dd>{value ?? <span aria-label="Unavailable">—</span>}</dd>
            </div>
          ))}
        </dl>
        <nav className="home-hero-actions" aria-label="Hero shortcuts">
          <Link to="/app/heroes" search={{ hero: selected.id, view: "armory" }}>
            <Shield aria-hidden />
            Armory
          </Link>
          <Link to="/app/heroes" search={{ hero: selected.id, view: "optimize" }}>
            <Layers aria-hidden />
            Gear
          </Link>
          <Link to="/app/intelligence" search={{ hero: selected.id, tab: "talents" }}>
            <GitFork aria-hidden />
            Talents
          </Link>
          <Link to="/app/heroes" search={{ hero: selected.id, view: "journey" }}>
            <Compass aria-hidden />
            Journey
          </Link>
        </nav>
        <div className="home-camp-actions">
          <a className="home-roster-jump" href="#home-roster">
            Your Heroes
          </a>
          <Link
            to="/app/heroes"
            search={{ hero: selected.id, view: "armory" }}
            className="home-feature-action"
          >
            Open Armory <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function NextSteps({ hero }: { hero: Hero }) {
  const links = [
    {
      tab: "gaps",
      name: "Gear Upgrade",
      detail: "Compare equipped gear",
      icon: Shield,
      artwork: "/art/home-gear.webp",
    },
    {
      tab: "dungeons",
      name: "Dungeon Finder",
      detail: "Explore loot for this hero",
      icon: DoorOpen,
      artwork: "/art/home-dungeon.webp",
    },
    {
      tab: "talents",
      name: "Talent Review",
      detail: "Open the talent calculator",
      icon: GitFork,
      artwork: null,
    },
  ] as const;
  return (
    <section className="home-next-steps" aria-labelledby="home-next-title">
      <header>
        <span className="home-step-emblem" aria-hidden="true">
          <Target size={34} />
        </span>
        <div>
          <h2 id="home-next-title">Next Steps</h2>
          <p>For {hero.firstName}</p>
        </div>
      </header>
      {links.map(({ tab, name, detail, icon: Icon, artwork }) => (
        <Link key={tab} to="/app/intelligence" search={{ tab, hero: hero.id }}>
          <span className="home-step-icon" aria-hidden="true">
            <Icon size={28} />
            {artwork && (
              <img
                src={artwork}
                alt=""
                width={192}
                height={192}
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            )}
          </span>
          <span className="home-step-copy">
            <strong>{name}</strong>
            <small>{detail}</small>
          </span>
          <ArrowRight size={17} aria-hidden />
        </Link>
      ))}
    </section>
  );
}
