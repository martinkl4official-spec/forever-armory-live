import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Loader2,
  Plus,
  ScrollText,
  Search,
  Sparkles,
  Swords,
  UserPlus,
  Users,
} from "lucide-react";

import { AppTabs } from "@/components/journey/AppTabs";
import { JourneyBackdrop } from "@/components/journey/JourneyBackdrop";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import { IosInstallHint } from "@/components/pwa/IosInstallHint";
import { Button } from "@/components/ui/button";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import { pickTip } from "@/lib/journey-tips";
import type { Hero } from "@/lib/journey-types";
import { getSocialSnapshot } from "@/lib/social.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Home — WoW Forever" }] }),
  component: HomeHub,
});

function HomeHub() {
  const { journey } = Route.useRouteContext();
  const list = useServerFn(listMyHeroes);
  const loadSocial = useServerFn(getSocialSnapshot);

  const [tip, setTip] = useState<string | null>(null);
  useEffect(() => setTip(pickTip()), []);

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

  const roster = heroesQuery.data ?? [];
  const primary = roster.find((h) => h.isPrimary) ?? roster[0] ?? null;
  const incomingRequests =
    socialQuery.data?.requests.filter((r) => r.direction === "incoming").length ?? 0;
  const incomingInvites = socialQuery.data?.incomingInvites.length ?? 0;
  const hasSocialPulse = incomingRequests > 0 || incomingInvites > 0;

  return (
    <main className="relative flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-background">
      <JourneyBackdrop dim />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <JourneyTopBar profile={journey.profile} />
        <AppTabs active="home" />

        <div className="armory-scroll min-h-0 flex-1 overflow-y-auto pt-6 sm:pt-10">
          <div className="mx-auto grid w-full max-w-lg content-start gap-5">
            <header className="animate-fade-up text-center">
              <div className="armory-rule mx-auto mb-4" aria-hidden />
              <h1 className="break-words text-3xl font-bold leading-tight text-gold sm:text-3xl">
                {journey.profile
                  ? `Welcome back, ${journey.profile.username}`
                  : "Welcome back, adventurer"}
              </h1>
            </header>

            <div className="grid content-start gap-4">
              {heroesQuery.isLoading ? (
                <div
                  role="status"
                  className="panel flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground"
                >
                  <Loader2 className="size-4 animate-spin text-primary" />
                  Loading your roster…
                </div>
              ) : heroesQuery.isError && !primary ? (
                <p role="status" className="panel px-5 py-6 text-sm text-destructive">
                  Your roster couldn&apos;t load. Try reopening Heroes.
                </p>
              ) : primary ? (
                <PrimaryHeroCard hero={primary} rosterCount={roster.length} />
              ) : (
                <div className="panel animate-fade-up flex flex-col items-center gap-3 px-5 py-6 text-center [--delay:80ms]">
                  <Sparkles className="size-5 text-primary" aria-hidden />
                  <p className="text-sm font-medium text-foreground">
                    No heroes on your journey yet
                  </p>
                  <Button asChild variant="hero" size="sm">
                    <Link to="/onboarding/hero" viewTransition>
                      <Plus />
                      Choose Your Hero
                    </Link>
                  </Button>
                </div>
              )}

              {hasSocialPulse && (
                <Link
                  to="/app/social"
                  viewTransition
                  className="panel-ascended pressable animate-fade-up flex items-center gap-3 p-4 transition-colors hover:border-primary/50 [--delay:120ms]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Users className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-sm font-semibold text-foreground">
                      Social pulse
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {[
                        incomingRequests > 0 &&
                          `${incomingRequests} friend request${incomingRequests === 1 ? "" : "s"}`,
                        incomingInvites > 0 &&
                          `${incomingInvites} Let\u2019s Play invite${incomingInvites === 1 ? "" : "s"}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
                </Link>
              )}
            </div>

            <section
              aria-label="Quick actions"
              className="animate-fade-up grid content-start gap-2.5 [--delay:160ms] sm:grid-cols-3"
            >
              <QuickAction to="/onboarding/hero" icon={Plus} label="Add hero" />
              <QuickAction to="/app/social" icon={UserPlus} label="Social" />
              <QuickAction to="/lookup" icon={Search} label="Lookup" />
            </section>

            <IosInstallHint className="animate-fade-up [--delay:200ms]" />

            <div className="panel-ascended animate-fade-up flex items-start gap-3 px-4 py-3 [--delay:220ms]">
              <ScrollText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <p className="text-xs text-muted-foreground sm:text-sm">
                <span className="font-semibold text-foreground">Tip: </span>
                <span
                  className={cn(
                    "transition-opacity duration-500",
                    tip ? "opacity-100" : "opacity-0",
                  )}
                >
                  {tip ?? "\u00a0"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function PrimaryHeroCard({ hero, rosterCount }: { hero: Hero; rosterCount: number }) {
  const factionLabel =
    hero.faction === "HORDE" ? "Horde" : hero.faction === "ALLIANCE" ? "Alliance" : "Neutral";

  return (
    <div
      className="home-hero-card panel-ascended edge-lit animate-fade-up overflow-hidden [--delay:80ms]"
      data-class={(hero.className ?? "").toLowerCase()}
    >
      <div className="relative flex items-center gap-4 p-4 sm:p-6">
        <span
          className={cn(
            "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/75 bg-background/70 sm:size-22",
            hero.faction === "HORDE" && "border-destructive/40",
            hero.faction === "ALLIANCE" && "border-accent/40",
          )}
        >
          {hero.avatarUrl || hero.renderUrl ? (
            <img
              src={hero.avatarUrl ?? hero.renderUrl!}
              alt=""
              className="size-full object-cover object-top"
              draggable={false}
            />
          ) : (
            <Swords className="size-5 text-primary" aria-hidden />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="max-w-full break-words font-display text-lg font-semibold text-gold sm:text-2xl">
              {hero.firstName} {hero.lastName}
            </p>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                hero.faction === "HORDE" && "bg-destructive/20 text-destructive",
                hero.faction === "ALLIANCE" && "bg-accent/20 text-accent",
                (!hero.faction || hero.faction === "NEUTRAL") && "bg-muted text-muted-foreground",
              )}
            >
              {factionLabel}
            </span>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {hero.level != null ? `Level ${hero.level}` : "Level —"}
            {hero.race ? ` ${hero.race}` : ""}
            {hero.className ? ` ${hero.className}` : ""}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Primary · {rosterCount} {rosterCount === 1 ? "hero" : "heroes"} in roster
          </p>
        </div>
      </div>

      <div className="border-t border-border/50 px-4 py-3 sm:px-6 sm:py-4">
        <Button asChild variant="hero" size="sm" className="h-11 w-full sm:w-auto">
          <Link to="/app/heroes" search={{ hero: hero.id }} viewTransition>
            Open armory
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  label,
}: {
  to: "/onboarding/hero" | "/app/social" | "/lookup";
  icon: typeof Plus;
  label: string;
}) {
  return (
    <Link
      to={to}
      viewTransition
      className="armory-link panel-ascended pressable flex items-center gap-2.5 px-3 py-3 text-sm font-semibold text-foreground hover:border-primary/50"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-3.5" aria-hidden />
      </span>
      {label}
    </Link>
  );
}
