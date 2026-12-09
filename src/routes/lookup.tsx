import { useEffect, useState } from "react";
import { ClientOnly, Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ScrollText, Search as SearchIcon, UserX } from "lucide-react";

import { ArmoryTools } from "@/components/eclipse/ArmoryTools";
import { JourneyBackdrop } from "@/components/journey/JourneyBackdrop";
import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { Button } from "@/components/ui/button";
import { ArmoryLoading, CharacterArmory } from "@/components/wow/CharacterArmory";
import { SearchBar } from "@/components/wow/SearchBar";
import { getArmoryStatus, lookupCharacter } from "@/lib/characters.functions";
import { loadRecentLookups, pushRecentLookup, type RecentLookup } from "@/lib/eclipse-recents";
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
  const [recents, setRecents] = useState<RecentLookup[]>([]);

  useEffect(() => {
    setRecents(loadRecentLookups());
  }, []);

  const hasName = !!first && !!last;

  const result = useQuery({
    queryKey: ["character", "v2", first?.toLowerCase(), last?.toLowerCase()],
    queryFn: () => lookup({ data: { firstName: first!, lastName: last! } }),
    enabled: hasName,
    staleTime: 1000 * 60 * 2,
    retry: false,
  });

  useEffect(() => {
    if (result.data?.status === "ok" && first && last) {
      setRecents(pushRecentLookup(first, last));
    }
  }, [result.data?.status, first, last]);

  function search(firstName: string, lastName: string) {
    navigate({ search: { first: firstName, last: lastName } });
  }

  const connected = status?.connected ?? false;
  const searchedLabel = hasName ? `${first} ${last}` : "";

  return (
    <main className="eclipse-shell eclipse-root flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-background">
      <header className="eclipse-topbar relative shrink-0">
        <div className="eclipse-topbar-inner mx-auto max-w-[var(--content-width)] gap-2 sm:gap-6">
          <Link
            to="/app"
            viewTransition
            aria-label="Go to Home"
            className="flex shrink-0 items-center gap-2 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <JourneyEmblem className="w-10 sm:w-12" />
            <span className="hidden font-display text-base font-bold tracking-wide text-foreground sm:inline">
              Forever Armory
            </span>
          </Link>

          <div className="ml-auto min-w-0 max-w-lg flex-1">
            <SearchBar
              initialFirst={first}
              initialLast={last}
              loading={result.isFetching}
              onSearch={search}
              compact
            />
          </div>
        </div>
      </header>

      <ClientOnly fallback={null}>
        <div className="eclipse-topbar relative shrink-0 border-t-0">
          <div className="mx-auto flex max-w-[var(--content-width)] flex-col gap-2 py-1.5">
            {recents.length > 0 && (
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <span className="text-xs text-muted-foreground">Recent</span>
                <div className="flex flex-wrap gap-1.5">
                  {recents.map((r) => (
                    <Button
                      key={`${r.first}-${r.last}-${r.at}`}
                      variant="chip"
                      size="sm"
                      className="h-9 px-2 text-xs"
                      onClick={() => search(r.first, r.last)}
                    >
                      {r.first} {r.last}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {!connected ? (
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <span className="text-xs text-muted-foreground">Samples</span>
                <div className="grid grid-cols-3 gap-1 sm:flex sm:flex-wrap sm:gap-1.5">
                  {SAMPLE_CHARACTERS.map((c) => (
                    <Button
                      key={`${c.name}-${c.surname}`}
                      variant="chip"
                      size="sm"
                      className="h-11 px-1 text-center text-[11px] leading-tight whitespace-normal sm:px-2.5 sm:text-xs"
                      onClick={() => search(c.name, c.surname!)}
                    >
                      {characterFullName(c)}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </ClientOnly>

      <div
        id="armory"
        className="armory-scroll relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto pt-2 sm:pt-4"
      >
        <div className="mx-auto h-full max-w-[var(--content-width)]">
          {!hasName && <EmptyState />}
          {hasName && result.isPending && <ArmoryLoading />}
          {hasName && result.data?.status === "ok" && (
            <div className="space-y-2">
              <ArmoryTools
                firstName={result.data.character.name}
                lastName={result.data.character.surname ?? ""}
                className={result.data.character.className}
                level={result.data.character.level}
                itemLevel={result.data.character.itemLevel ?? null}
                realm={result.data.character.realm}
                source={result.data.source}
              />
              <CharacterArmory
                key={searchedLabel}
                character={result.data.character}
                source={result.data.source}
              />
            </div>
          )}
        </div>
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
    <div className="eclipse-root relative flex min-h-full items-center overflow-hidden px-5 py-9 sm:px-12 lg:px-16">
      <div className="eclipse-welcome-aurora opacity-50" aria-hidden />
      {withHero && <JourneyBackdrop contained />}
      <div className="animate-fade-up eclipse-panel relative z-10 w-full max-w-xl">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-primary/30 bg-background/75 text-primary sm:mb-5">
          <Icon className="size-5" aria-hidden />
        </div>
        <p className="eclipse-kicker">Lookup</p>
        <h1 className="eclipse-title max-w-[16ch] break-words">{title}</h1>
        <p className="eclipse-sub max-w-[36ch]">{children}</p>
      </div>
    </div>
  );
}
