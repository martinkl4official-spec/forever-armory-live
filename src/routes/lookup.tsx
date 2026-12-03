import { ClientOnly, Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ScrollText, Search as SearchIcon, UserX } from "lucide-react";

import logo from "@/assets/Gold W Emblem with Teal Circle.png";
import heroImage from "@/assets/hero-landscape.webp";
import { Button } from "@/components/ui/button";
import { CharacterArmory } from "@/components/wow/CharacterArmory";
import { SearchBar } from "@/components/wow/SearchBar";
import { getArmoryStatus, lookupCharacter } from "@/lib/characters.functions";
import { SAMPLE_CHARACTERS } from "@/lib/sample-characters";
import { characterFullName } from "@/lib/wow-types";

const searchSchema = z.object({
  first: z.string().optional(),
  last: z.string().optional(),
});

const statusQuery = queryOptions({
  queryKey: ["armory-status"],
  queryFn: () => getArmoryStatus(),
  staleTime: 1000 * 60 * 5,
});

export const Route = createFileRoute("/lookup")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(statusQuery),
  head: () => ({
    meta: [
      { title: "WoW Forever Armory" },
      {
        name: "description",
        content: "Look up any World of Warcraft Forever character and inspect their gear.",
      },
      { property: "og:title", content: "WoW Forever Armory" },
      {
        property: "og:description",
        content: "Look up any World of Warcraft Forever character and inspect their gear.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { first, last } = Route.useSearch();
  const navigate = useNavigate({ from: "/lookup" });
  const lookup = useServerFn(lookupCharacter);
  const { data: status } = useQuery(statusQuery);

  const hasName = !!first && !!last;

  const result = useQuery({
    queryKey: ["character", "v2", first?.toLowerCase(), last?.toLowerCase()],
    queryFn: () => lookup({ data: { firstName: first!, lastName: last! } }),
    enabled: hasName,
    staleTime: 1000 * 60 * 2,
    retry: false,
  });

  function search(firstName: string, lastName: string) {
    navigate({ search: { first: firstName, last: lastName } });
  }

  const connected = status?.connected ?? false;
  const searchedLabel = hasName ? `${first} ${last}` : "";

  return (
    <main className="flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-background">
      {/* Compact app chrome — logo + search always visible */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-border/50 bg-card/80 px-2 py-1.5 backdrop-blur-md sm:gap-3 sm:px-3 sm:py-2">
        <Link
          to="/app"
          viewTransition
          aria-label="Go to Home"
          className="flex shrink-0 items-center gap-2 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <img
            src={logo}
            alt=""
            className="logo-shadow h-9 w-auto object-contain sm:h-11"
            width={128}
            height={128}
            draggable={false}
          />
          <div className="hidden min-w-0 sm:block">
            <p className="truncate font-display text-sm font-semibold leading-tight text-gold">
              Forever Armory
            </p>
            <p className="truncate text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Character overview
            </p>
          </div>
        </Link>

        <div className="min-w-0 flex-1">
          <SearchBar
            initialFirst={first}
            initialLast={last}
            loading={result.isFetching}
            onSearch={search}
            compact
          />
        </div>
      </header>

      <ClientOnly fallback={null}>
        {!connected ? (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/40 bg-background/60 px-2 py-1 sm:px-3">
            <span className="text-[10px] text-muted-foreground sm:text-xs">Samples:</span>
            {SAMPLE_CHARACTERS.map((c) => (
              <Button
                key={`${c.name}-${c.surname}`}
                variant="chip"
                size="sm"
                className="h-6 px-2 text-[10px] sm:h-7 sm:text-xs"
                onClick={() => search(c.name, c.surname!)}
              >
                {characterFullName(c)}
              </Button>
            ))}
          </div>
        ) : null}
      </ClientOnly>

      {/* Main stage fills remaining viewport — no page scroll */}
      <div
        id="armory"
        className="relative min-h-0 flex-1 overflow-hidden px-1.5 py-1.5 sm:px-3 sm:py-2"
      >
        {!hasName && <EmptyState />}
        {hasName && result.isPending && <LoadingState />}
        {hasName && result.data?.status === "ok" && (
          <CharacterArmory character={result.data.character} source={result.data.source} />
        )}
        {hasName && result.data?.status === "not_found" && (
          <Message icon={UserX} title={`No hero named “${searchedLabel}”`}>
            {result.data.source === "sample"
              ? "Live search isn't connected yet — try a sample hero above."
              : "Check both names. Profiles appear for level 10+ after logout."}
          </Message>
        )}
        {hasName && (result.data?.status === "error" || result.isError) && (
          <Message icon={ScrollText} title="The armory didn't answer">
            {result.data?.status === "error"
              ? result.data.message
              : "Please try again in a moment."}
          </Message>
        )}
      </div>
    </main>
  );
}

function EmptyState() {
  return (
    <Message icon={SearchIcon} title="Search for a hero" withHero>
      Enter first and last name above to open their overview and gear.
    </Message>
  );
}

function LoadingState() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5" aria-busy="true">
      <div className="h-12 shrink-0 animate-pulse rounded-xl bg-surface sm:h-14" />
      <div className="grid min-h-0 flex-1 grid-cols-[auto_1fr_auto] gap-1.5">
        <div className="flex w-9 flex-col justify-between gap-1 sm:w-11">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-md bg-surface" />
          ))}
        </div>
        <div className="min-h-0 animate-pulse rounded-xl bg-surface" />
        <div className="flex w-9 flex-col justify-between gap-1 sm:w-11">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-md bg-surface" />
          ))}
        </div>
      </div>
      <div className="mx-auto h-9 w-36 shrink-0 animate-pulse rounded-md bg-surface" />
    </div>
  );
}

function Message({
  icon: Icon,
  title,
  children,
  withHero = false,
}: {
  icon: typeof SearchIcon;
  title: string;
  children: React.ReactNode;
  withHero?: boolean;
}) {
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden rounded-xl p-3">
      {withHero && (
        <div className="absolute inset-0" aria-hidden>
          <img
            src={heroImage}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-hero-fade" />
          <div className="absolute inset-0 bg-bottom-fade" />
          <div className="absolute inset-0 bg-background/40" />
        </div>
      )}
      <div className="panel relative z-10 flex max-w-md flex-col items-center px-5 py-6 text-center shadow-float">
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden />
        </div>
        <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
        <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{children}</p>
      </div>
    </div>
  );
}
