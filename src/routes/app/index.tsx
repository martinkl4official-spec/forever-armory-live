import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Database,
  GitCompare,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";

import { ActivityJournal } from "@/components/eclipse/ActivityJournal";
import { AppShell } from "@/components/eclipse/AppShell";
import { FactionBadge } from "@/components/eclipse/FactionBadge";
import { IntelQuickJump } from "@/components/eclipse/IntelQuickJump";
import { PinnedRoster } from "@/components/eclipse/PinnedRoster";
import { RosterFacts } from "@/components/eclipse/RosterFacts";
import { HomeSkeleton } from "@/components/eclipse/SkeletonBlock";
import { TipTone } from "@/components/eclipse/TipTone";
import { QuickFab } from "@/components/eclipse/QuickFab";
import { IosInstallHint } from "@/components/pwa/IosInstallHint";
import { Button } from "@/components/ui/button";
import { classLightKey } from "@/lib/ascension";
import { buildAdvisorTips } from "@/lib/eclipse-advisor";
import { ECLIPSE_EMPTY } from "@/lib/eclipse-copy";
import { dismissTip, loadDismissedTips } from "@/lib/eclipse-dismissed-tips";
import { eclipseGreeting } from "@/lib/eclipse-greeting";
import { loadPinnedHeroIds } from "@/lib/eclipse-pins";
import { loadEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
import {
  getHeroIntelligenceContext,
  listMyGearSets,
  listMyTalentBuilds,
} from "@/lib/intelligence.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";
import { getSocialSnapshot } from "@/lib/social.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Home — Forever Armory Eclipse" }] }),
  component: HomeHub,
});

function HomeHub() {
  const { journey } = Route.useRouteContext();
  const list = useServerFn(listMyHeroes);
  const loadSocial = useServerFn(getSocialSnapshot);
  const loadBuilds = useServerFn(listMyTalentBuilds);
  const loadGearSets = useServerFn(listMyGearSets);
  const loadHeroCtx = useServerFn(getHeroIntelligenceContext);
  const [compact, setCompact] = useState(false);
  const [hideFab, setHideFab] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [dismissedTips, setDismissedTips] = useState<string[]>([]);

  useEffect(() => {
    const s = loadEclipseSettings();
    setCompact(s.compactHome || s.density === "compact");
    setHideFab(s.hideFab);
    setPinnedIds(loadPinnedHeroIds());
    setDismissedTips(loadDismissedTips());
  }, []);

  const heroesQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => list(),
    staleTime: 1000 * 30,
  });
  const socialQuery = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 1000 * 15,
  });
  const buildsQuery = useQuery({
    queryKey: ["intel-talent-builds"],
    queryFn: () => loadBuilds(),
    staleTime: 1000 * 60,
  });
  const gearSetsQuery = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => loadGearSets(),
    staleTime: 1000 * 60,
  });

  const roster = heroesQuery.data ?? [];
  const primary = roster.find((h) => h.isPrimary) ?? roster[0] ?? null;
  const pinnedHeroes = useMemo(
    () => roster.filter((h) => pinnedIds.includes(h.id)),
    [roster, pinnedIds],
  );

  const heroCtxQuery = useQuery({
    queryKey: ["intel-hero-ctx", primary?.id],
    enabled: Boolean(primary?.id),
    queryFn: () => loadHeroCtx({ data: { heroId: primary!.id } }),
    staleTime: 1000 * 60,
  });
  const journalEntries =
    heroCtxQuery.data && "equipmentHistory" in heroCtxQuery.data
      ? heroCtxQuery.data.equipmentHistory.slice(0, 5).map((snap) => ({
          id: snap.id,
          capturedAt: snap.capturedAt,
          itemLevel: snap.itemLevel,
          label: "Equipment snapshot",
        }))
      : [];
  const incomingRequests =
    socialQuery.data?.requests.filter((r) => r.direction === "incoming").length ?? 0;
  const incomingInvites = socialQuery.data?.incomingInvites.length ?? 0;
  const socialBadge = incomingRequests + incomingInvites;

  const alerts = useMemo(() => {
    const rows: { id: string; title: string; detail: string; href?: string }[] = [];
    if (incomingRequests > 0) {
      rows.push({
        id: "friend-req",
        title: `${incomingRequests} friend request${incomingRequests === 1 ? "" : "s"}`,
        detail: "Respond in Social",
        href: "/app/social",
      });
    }
    if (incomingInvites > 0) {
      rows.push({
        id: "play-inv",
        title: `${incomingInvites} Let’s Play invite${incomingInvites === 1 ? "" : "s"}`,
        detail: "Accept or decline in Social",
        href: "/app/social",
      });
    }
    return rows;
  }, [incomingRequests, incomingInvites]);

  const tips = buildAdvisorTips({
    hasHero: Boolean(primary),
    level: primary?.level ?? null,
    itemLevel: primary?.itemLevel ?? null,
    equippedCount: 0,
    liveTalentPoints: null,
    liveTalentState: null,
    talentBuildCount: buildsQuery.data?.builds?.length ?? 0,
    gearSetCount: gearSetsQuery.data?.sets?.length ?? 0,
    socialAlerts: socialBadge,
  }).filter((tip) => !dismissedTips.includes(tip.id));

  return (
    <AppShell profile={journey.profile} active="home" socialBadge={socialBadge} alerts={alerts}>
      <div className={cn("space-y-4", compact && "space-y-3")}>
        <header className="animate-fade-up">
          <p className="eclipse-kicker">
            {eclipseGreeting()} · Command center
          </p>
          <h1 className="eclipse-title">
            {journey.profile ? `${journey.profile.username}` : "Adventurer"}
          </h1>
          <p className="eclipse-sub">
            Forever EU armory, Intelligence, and warband — one atlas.{" "}
            <span className="eclipse-desktop-hint">Ctrl/Cmd+K for commands.</span>
          </p>
        </header>

        <QuickSearchBar />

        {heroesQuery.isLoading ? (
          <HomeSkeleton />
        ) : primary ? (
          <PrimaryHeroBand hero={primary} rosterCount={roster.length} />
        ) : (
          <div className="eclipse-empty flex flex-col items-center gap-3">
            <Sparkles className="size-5 text-primary" aria-hidden />
            <p className="text-sm font-medium text-foreground">No heroes on your journey yet</p>
            <p className="max-w-sm text-xs text-muted-foreground">{ECLIPSE_EMPTY.noHero}</p>
            <Button asChild variant="hero" size="sm">
              <Link to="/onboarding/hero" viewTransition>
                <Plus />
                Choose Your Hero
              </Link>
            </Button>
          </div>
        )}

        <div className="eclipse-stat-grid animate-fade-up [--delay:60ms]">
          <div className="eclipse-stat">
            <strong>{roster.length}</strong>
            <span>Heroes</span>
          </div>
          <div className="eclipse-stat">
            <strong>{buildsQuery.data?.builds?.length ?? 0}</strong>
            <span>Talent builds</span>
          </div>
          <div className="eclipse-stat">
            <strong>{gearSetsQuery.data?.sets?.length ?? 0}</strong>
            <span>Gear targets</span>
          </div>
          <div className={cn("eclipse-stat", tips.length > 0 && "text-primary")}>
            <strong className={tips.length > 0 ? "text-primary" : undefined}>{tips.length}</strong>
            <span>Advisor tips</span>
          </div>
        </div>

        <PinnedRoster heroes={pinnedHeroes} />
        <RosterFacts heroes={roster} />

        {primary && (
          <section aria-label="Intelligence shortcuts" className="animate-fade-up [--delay:80ms]">
            <div className="mb-2 flex items-center gap-2">
              <p className="eclipse-kicker">Intelligence</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-green-500/30 bg-green-500/10 px-2 py-0.5 text-[10px] font-medium text-green-400">
                <span className="size-1.5 rounded-full bg-green-400" aria-hidden />
                ForeverDB live
              </span>
            </div>
            <IntelQuickJump heroId={primary.id} />
          </section>
        )}

        {socialBadge > 0 && (
          <Link to="/app/social" viewTransition className="eclipse-pulse pressable animate-fade-up [--delay:90ms]">
            <span className="eclipse-pulse-dot" aria-hidden />
            <span className="min-w-0 flex-1">
              <strong className="block text-sm text-foreground">Social pulse</strong>
              <span className="block text-xs text-muted-foreground">
                {[
                  incomingRequests > 0 &&
                    `${incomingRequests} friend request${incomingRequests === 1 ? "" : "s"}`,
                  incomingInvites > 0 &&
                    `${incomingInvites} Let’s Play invite${incomingInvites === 1 ? "" : "s"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <ArrowRight className="size-4 text-primary" aria-hidden />
          </Link>
        )}

        <section aria-label="Quick actions" className="animate-fade-up [--delay:110ms]">
          <p className="eclipse-kicker mb-2">Launch</p>
          <div className="eclipse-action-grid">
            <Link
              to="/app/heroes"
              {...(primary ? { search: { hero: primary.id } } : {})}
              viewTransition
              className="eclipse-action pressable"
            >
              <span className="eclipse-action-icon">
                <Swords className="size-3.5" />
              </span>
              <strong>Armory</strong>
              <span>Official Forever paperdoll</span>
            </Link>
            <Link
              to="/app/intelligence"
              search={primary ? { tab: "talents", hero: primary.id } : { tab: "talents" }}
              viewTransition
              className="eclipse-action pressable"
            >
              <span className="eclipse-action-icon">
                <Sparkles className="size-3.5" />
              </span>
              <strong>Talents</strong>
              <span>Forever calculator</span>
            </Link>
            <Link to="/app/social" viewTransition className="eclipse-action pressable">
              <span className="eclipse-action-icon">
                <Users className="size-3.5" />
              </span>
              <strong>Warband</strong>
              <span>Friends & invites</span>
            </Link>
            <Link to="/lookup" viewTransition className="eclipse-action pressable">
              <span className="eclipse-action-icon">
                <Search className="size-3.5" />
              </span>
              <strong>Lookup</strong>
              <span>Any Forever hero</span>
            </Link>
            <Link to="/app/items" viewTransition className="eclipse-action pressable">
              <span className="eclipse-action-icon">
                <Database className="size-3.5" />
              </span>
              <strong>Items</strong>
              <span>ForeverDB explorer</span>
            </Link>
            {primary && (
              <Link
                to="/app/heroes"
                search={{ hero: primary.id }}
                viewTransition
                className="eclipse-action pressable"
              >
                <span className="eclipse-action-icon">
                  <Trophy className="size-3.5" />
                </span>
                <strong>Journey</strong>
                <span>Hero milestones</span>
              </Link>
            )}
          </div>
        </section>

        {roster.length >= 2 && (
          <Link
            to="/app/compare"
            viewTransition
            className="eclipse-panel pressable flex items-center gap-3 animate-fade-up [--delay:130ms]"
          >
            <span className="eclipse-action-icon">
              <GitCompare className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm">Compare heroes</strong>
              <span className="block text-xs text-muted-foreground">
                Level, item level, class — factual roster stats
              </span>
            </span>
            <ArrowRight className="size-4 text-primary" />
          </Link>
        )}

        <div className="animate-fade-up [--delay:140ms]">
          <ActivityJournal entries={journalEntries} {...(primary ? { heroId: primary.id } : {})} />
        </div>

        <section className="eclipse-panel animate-fade-up [--delay:150ms]">
          <p className="eclipse-kicker">Azeroth Advisor</p>
          <h2 className="mt-1 font-display text-lg text-foreground">Next moves</h2>
          <ul className="mt-3 space-y-2">
            {tips.length === 0 && (
              <li className="text-sm text-muted-foreground">
                No open tips right now. New signals will appear as your roster and builds change.
              </li>
            )}
            {tips.map((tip) => (
              <li key={tip.id} className="space-y-1">
                {tip.href ? (
                  tip.href === "/app/intelligence" && primary ? (
                    <Link
                      to="/app/intelligence"
                      search={{ tab: "overview", hero: primary.id }}
                      viewTransition
                      className="eclipse-list-item pressable"
                    >
                      <TipBody tip={tip} />
                    </Link>
                  ) : (
                    <Link to={tip.href} viewTransition className="eclipse-list-item pressable">
                      <TipBody tip={tip} />
                    </Link>
                  )
                ) : (
                  <div className="eclipse-list-item">
                    <TipBody tip={tip} />
                  </div>
                )}
                <button
                  type="button"
                  className="px-1 text-[11px] text-muted-foreground underline-offset-2 hover:underline"
                  onClick={() => setDismissedTips(dismissTip(tip.id))}
                >
                  Dismiss tip
                </button>
              </li>
            ))}
          </ul>
        </section>

        <IosInstallHint className="animate-fade-up [--delay:180ms]" />
      </div>
      {!hideFab && <QuickFab {...(primary ? { heroId: primary.id } : {})} />}
    </AppShell>
  );
}

function TipBody({ tip }: { tip: { title: string; detail: string; tone: "info" | "action" | "good" } }) {
  return (
    <span className="flex min-w-0 flex-1 items-start gap-2">
      <TipTone tone={tip.tone} className="mt-1.5" />
      <span className="min-w-0 flex-1">
        <strong className="block text-sm text-foreground">{tip.title}</strong>
        <span className="block text-xs text-muted-foreground">{tip.detail}</span>
      </span>
    </span>
  );
}

function QuickSearchBar() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    // Dispatch to item explorer with pre-filled query
    void navigate({ to: "/app/items", search: { q: query, section: "items" } });
    setQ("");
  }

  return (
    <form
      onSubmit={handleSearch}
      className="relative animate-fade-up [--delay:40ms]"
      role="search"
      aria-label="Quick item search"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search Forever items, spells, sets…"
        className="h-11 w-full rounded-xl border border-border/60 bg-background/70 pl-9 pr-16 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
      />
      {q && (
        <button
          type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-primary/15 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/25"
        >
          Search
        </button>
      )}
    </form>
  );
}

function PrimaryHeroBand({ hero, rosterCount }: { hero: Hero; rosterCount: number }) {
  return (
    <article
      className="eclipse-hero-band animate-fade-up"
      data-class={classLightKey(hero.className)}
    >
      <div className="relative z-[1] flex items-center gap-4 p-4 sm:p-5">
        <span
          className={cn(
            "eclipse-avatar size-16 sm:size-20",
            hero.faction === "HORDE" && "border-destructive/45",
            hero.faction === "ALLIANCE" && "border-accent/45",
          )}
        >
          {hero.avatarUrl || hero.renderUrl ? (
            <img src={hero.avatarUrl ?? hero.renderUrl!} alt="" draggable={false} />
          ) : (
            <span className="grid size-full place-items-center">
              <Swords className="size-5 text-primary" aria-hidden />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl text-primary sm:text-2xl">
              {hero.firstName} {hero.lastName}
            </h2>
            <FactionBadge faction={hero.faction} />
          </div>
          <p className="text-sm text-muted-foreground">
            {hero.level != null ? `Level ${hero.level}` : "Level —"}
            {hero.race ? ` · ${hero.race}` : ""}
            {hero.className ? ` · ${hero.className}` : ""}
            {hero.itemLevel != null ? ` · ilvl ${hero.itemLevel}` : ""}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Primary · {rosterCount} in roster
          </p>
          {hero.level != null && hero.level < 60 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-border/40">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-primary/60 transition-[width]"
                  style={{ width: `${Math.round((hero.level / 60) * 100)}%` }}
                />
              </div>
              <span className="text-[10px] tabular-nums text-muted-foreground">{hero.level}/60</span>
            </div>
          )}
        </div>
      </div>
      <div className="relative z-[1] flex flex-wrap gap-2 border-t border-border/40 px-4 py-3 sm:px-5">
        <Button asChild variant="hero" size="sm">
          <Link to="/app/heroes" search={{ hero: hero.id }} viewTransition>
            Open armory
            <ArrowRight />
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link
            to="/app/intelligence"
            search={{ tab: "overview", hero: hero.id }}
            viewTransition
          >
            Intelligence
          </Link>
        </Button>
      </div>
    </article>
  );
}
