import { useEffect, useState } from "react";
import { ClientOnly, Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ScrollText, Search as SearchIcon, UserX } from "lucide-react";

import { PublicHeader } from "@/components/journey/PublicHeader";
import { ArmoryLoading, CharacterArmory } from "@/components/wow/CharacterArmory";
import { SearchBar } from "@/components/wow/SearchBar";
import { getArmoryStatus, lookupCharacter } from "@/lib/characters.functions";
import { loadRecentLookups, pushRecentLookup, type RecentLookup } from "@/lib/eclipse-recents";
import { SAMPLE_CHARACTERS } from "@/lib/sample-characters";
import { characterFullName, type LookupResult } from "@/lib/wow-types";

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
  const queryClient = useQueryClient();
  const { data: status } = useQuery(statusQuery);
  const [recents, setRecents] = useState<RecentLookup[]>([]);

  useEffect(() => {
    setRecents(loadRecentLookups());
  }, []);

  const hasName = !!first && !!last;

  const queryKey = ["character", "v2", first?.toLowerCase(), last?.toLowerCase()];
  const result = useQuery({
    queryKey,
    queryFn: () => lookup({ data: { firstName: first!, lastName: last! } }),
    enabled: hasName,
    staleTime: 1000 * 60 * 2,
    retry: false,
    refetchOnWindowFocus: false,
  });

  async function refreshCharacter(firstName: string, lastName: string) {
    const next = await lookup({ data: { firstName, lastName, fresh: true } });
    if (next.status === "error") return next.message;
    if (next.status === "not_found") return "Blizzard no longer lists this character.";
    if (next.source !== "blizzard") return "Live character data is currently unavailable.";
    await queryClient.cancelQueries({ queryKey, exact: true });
    queryClient.setQueryData<LookupResult>(queryKey, (previous) => ({
      ...next,
      character: {
        ...next.character,
        renderUrl:
          next.character.renderUrl ??
          (previous?.status === "ok" ? previous.character.renderUrl : undefined),
        avatarUrl:
          next.character.avatarUrl ??
          (previous?.status === "ok" ? previous.character.avatarUrl : undefined),
        professions:
          next.character.professions ??
          (previous?.status === "ok" ? previous.character.professions : undefined),
      },
    }));
    return undefined;
  }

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
    <div className="public-page">
      <PublicHeader />
      <main className="public-wrap lookup-wrap">
        <header className={hasName ? "lookup-heading compact" : "lookup-heading"}>
          <div>
            <p className="public-overline">Forever EU</p>
            <h1>Character lookup</h1>
            {!hasName && <p>Search by first and last name to inspect a hero’s equipment.</p>}
          </div>
          <SearchBar
            initialFirst={first}
            initialLast={last}
            loading={result.isFetching}
            onSearch={search}
            compact
          />
        </header>
        <ClientOnly fallback={null}>
          <div className="lookup-suggestions">
            {recents.length > 0 && (
              <details>
                <summary>Recent searches</summary>
                <div>
                  {recents.map((r) => (
                    <button
                      type="button"
                      key={r.first + "-" + r.last}
                      onClick={() => search(r.first, r.last)}
                    >
                      {r.first} {r.last}
                    </button>
                  ))}
                </div>
              </details>
            )}
            {!connected && (
              <div>
                <span>Sample heroes</span>
                {SAMPLE_CHARACTERS.map((c) => (
                  <button
                    type="button"
                    key={characterFullName(c)}
                    onClick={() => search(c.name, c.surname!)}
                  >
                    {characterFullName(c)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </ClientOnly>
        <div id="armory" aria-busy={result.isFetching}>
          {" "}
          {hasName && result.isPending && <ArmoryLoading />}
          {hasName && result.data?.status === "ok" && (
            <div className="space-y-2">
              <CharacterArmory
                key={searchedLabel}
                character={result.data.character}
                source={result.data.source}
                fetching={result.isFetching}
                onRefresh={first && last ? () => refreshCharacter(first, last) : undefined}
              />
            </div>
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
    </div>
  );
}

function Message({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof SearchIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="lookup-message" role="status">
      <Icon size={22} aria-hidden />
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
    </section>
  );
}
