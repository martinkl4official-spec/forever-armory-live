import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ScrollText, UserX } from "lucide-react";
import { z } from "zod";

import { HeroSelectionCard } from "@/components/journey/HeroSelectionCard";
import { JourneyBackdrop } from "@/components/journey/JourneyBackdrop";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/wow/SearchBar";
import { getArmoryStatus, lookupCharacter } from "@/lib/characters.functions";
import { addHero } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import { SAMPLE_CHARACTERS } from "@/lib/sample-characters";
import { characterFullName } from "@/lib/wow-types";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  first: z.string().optional(),
  last: z.string().optional(),
});

export const Route = createFileRoute("/onboarding/hero")({
  validateSearch: searchSchema,
  // Players who already have heroes come back here to add more.
  beforeLoad: () => guardJourney(["choose-hero", "app"]),
  head: () => ({ meta: [{ title: "Choose Your Hero — Forever Armory Eclipse" }] }),
  component: ChooseHero,
});

function ChooseHero() {
  const { journey } = Route.useRouteContext();
  const { first, last } = Route.useSearch();
  const navigate = useNavigate({ from: "/onboarding/hero" });
  const router = useRouter();
  const lookup = useServerFn(lookupCharacter);
  const saveHero = useServerFn(addHero);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const hasName = !!first && !!last;
  const status = useQuery({
    queryKey: ["armory-status"],
    queryFn: () => getArmoryStatus(),
    staleTime: 1000 * 60 * 5,
  });

  const result = useQuery({
    queryKey: ["character", "choose-hero", first?.toLowerCase(), last?.toLowerCase()],
    queryFn: () => lookup({ data: { firstName: first!, lastName: last! } }),
    enabled: hasName,
    staleTime: 1000 * 60 * 2,
    retry: false,
  });

  const character = result.data?.status === "ok" ? result.data.character : null;
  const characterKey = character
    ? `${character.name}-${character.surname ?? ""}`.toLowerCase()
    : null;
  const isSelected = !!characterKey && selectedKey === characterKey;

  useEffect(() => {
    if (characterKey) setSelectedKey(characterKey);
  }, [characterKey]);

  function search(firstName: string, lastName: string) {
    setSaveError(null);
    setSelectedKey(null);
    navigate({ search: { first: firstName, last: lastName }, replace: true });
  }

  async function confirmHero() {
    if (!first || !last || !isSelected) return;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveHero({ data: { firstName: first, lastName: last } });
      if (!saved.ok) {
        setSaveError(saved.message);
        return;
      }
      await router.invalidate();
      await navigate({ to: "/app", viewTransition: true });
    } catch (error) {
      console.error("Add hero failed", error);
      setSaveError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const connected = status.data?.connected ?? false;
  const samples = SAMPLE_CHARACTERS.slice(0, 4);

  return (
    <main className="eclipse-welcome eclipse-root relative h-dvh w-full overflow-y-auto overflow-x-hidden">
      <div className="eclipse-welcome-aurora opacity-70" aria-hidden />
      <JourneyBackdrop dim />
      <div className="relative z-10 flex min-h-full flex-col">
        <JourneyTopBar profile={journey.profile} />

        <section className="eclipse-scroll flex flex-1 flex-col items-center pt-6 sm:pt-10">
          <div className="w-full max-w-md text-center">
            <p className="eclipse-kicker animate-fade-up break-words">
              {journey.profile ? `Greetings, ${journey.profile.username}` : "Greetings, adventurer"}
            </p>
            <h1 className="eclipse-title animate-fade-up mt-2 [--delay:80ms]">
              Choose Your Hero
            </h1>
            <p className="eclipse-sub animate-fade-up mx-auto [--delay:140ms]">
              Every great journey begins with a Forever name.
            </p>
          </div>

          <div className="animate-fade-up mt-5 w-full max-w-md [--delay:200ms]">
            <SearchBar
              initialFirst={first}
              initialLast={last}
              loading={result.isFetching}
              onSearch={search}
              compact
            />
          </div>

          {!hasName && (
            <div className="animate-fade-up mt-5 w-full max-w-md [--delay:260ms]">
              <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <ScrollText className="size-3.5 text-primary" aria-hidden />
                {connected ? "Enter a Forever first and last name" : "Try a sample hero"}
              </p>
              {!connected && (
                <div className="flex flex-wrap gap-2">
                  {samples.map((sample) => (
                    <Button
                      key={`${sample.name}-${sample.surname}`}
                      type="button"
                      variant="chip"
                      size="sm"
                      onClick={() => search(sample.name, sample.surname!)}
                      className="h-11 px-3"
                    >
                      {characterFullName(sample)}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex w-full max-w-md flex-1 flex-col items-center">
            {hasName && result.isFetching && (
              <div
                role="status"
                className="panel-ascended flex w-full flex-col items-center gap-3 py-10 text-muted-foreground"
              >
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="text-sm">Searching the Forever armory…</p>
              </div>
            )}

            {hasName && !result.isFetching && result.data?.status === "not_found" && (
              <div className="panel-ascended flex w-full flex-col items-center gap-3 px-5 py-8 text-center">
                <UserX className="size-8 text-muted-foreground" aria-hidden />
                <p className="text-sm font-medium text-foreground">No hero found</p>
                <p className="text-xs text-muted-foreground">
                  No character named {first} {last} walks Forever. Check the spelling.
                </p>
              </div>
            )}

            {hasName &&
              !result.isFetching &&
              (result.isError || result.data?.status === "error") && (
                <div
                  role="status"
                  className="panel w-full px-5 py-6 text-center text-sm text-destructive"
                >
                  {result.data?.status === "error"
                    ? result.data.message
                    : "The armory didn't answer. Please try again."}
                </div>
              )}

            {character && !result.isFetching && (
              <div className="animate-fade-up flex w-full flex-col items-center gap-4">
                <HeroSelectionCard
                  character={character}
                  selected={isSelected}
                  onSelect={() => setSelectedKey(characterKey)}
                />

                <div aria-live="polite" className="w-full empty:hidden">
                  {saveError && (
                    <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-center text-xs text-destructive">
                      {saveError}
                    </p>
                  )}
                </div>

                <Button
                  variant="hero"
                  size="lg"
                  disabled={!isSelected || saving}
                  onClick={confirmHero}
                  className={cn("h-11 w-full max-w-sm", !isSelected && "opacity-60")}
                >
                  {saving ? <Loader2 className="animate-spin" /> : null}
                  Add Hero to Your Journey
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
