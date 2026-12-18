import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { SkeletonBlock } from "@/components/eclipse/SkeletonBlock";
import { z } from "zod";

import { AppShell } from "@/components/eclipse/AppShell";
import { LearningRoom, type LearningHeroContext } from "@/components/eclipse/LearningRoom";
import { FOREVER_CLASS_SLUGS, type ForeverClassSlug } from "@/lib/intelligence/types";
import { resolveLearningClass } from "@/lib/learning/room";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";

const searchSchema = z.object({
  hero: z.string().trim().min(1).max(80).optional().catch(undefined),
  class: z.enum(FOREVER_CLASS_SLUGS).optional().catch(undefined),
  spell: z
    .union([z.string().trim().min(1).max(80), z.number().int().positive().transform(String)])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/app/learning")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Learning Room — Forever Armory" }] }),
  component: LearningPage,
});

function compactSearch(search: {
  hero?: string | undefined;
  class?: ForeverClassSlug | undefined;
  spell?: string | undefined;
}) {
  return {
    ...(search.hero ? { hero: search.hero } : {}),
    ...(search.class ? { class: search.class } : {}),
    ...(search.spell ? { spell: search.spell } : {}),
  };
}

function LearningPage() {
  const { journey } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const listHeroes = useServerFn(listMyHeroes);
  const heroes = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => listHeroes(),
    staleTime: 30_000,
    enabled: Boolean(search.hero),
  });
  const heroLoading = Boolean(search.hero) && heroes.isLoading;
  const selected = heroes.data?.find((hero) => hero.id === search.hero);
  const classSlug = resolveLearningClass(
    search.class,
    heroLoading ? undefined : selected?.className,
  );
  const hero: LearningHeroContext | null = selected
    ? {
        id: selected.id,
        name: `${selected.firstName} ${selected.lastName}`,
        className: selected.className,
        level: selected.level,
      }
    : null;

  function go(next: { class?: ForeverClassSlug; spell?: string }) {
    void navigate({
      search: compactSearch({
        hero: search.hero,
        class: next.class ?? classSlug,
        spell: next.spell,
      }),
      resetScroll: false,
    });
  }

  return (
    <AppShell profile={journey.profile} active="learning" wide>
      <div className="space-y-4">
        <nav className="lodge-path" aria-label="Room navigation">
          <Link to="/app" search={{ hero: search.hero }}>
            <ArrowLeft size={16} aria-hidden /> Campsite
          </Link>
          <Link to="/app/map" search={{ hero: search.hero }} viewTransition>
            Map Table
          </Link>
        </nav>
        {heroLoading && !search.class ? (
          <div className="learning-room" role="status" aria-label="Loading hero">
            <header className="lodge-scene learning-scene">
              <div className="lodge-scene-copy">
                <h1>Learning Room</h1>
              </div>
            </header>
            <div className="learning-workspace">
              <SkeletonBlock className="h-56" />
              <SkeletonBlock className="h-56" />
            </div>
          </div>
        ) : (
          <>
            {search.hero && heroes.isError && (
              <p role="alert">Hero roster unavailable. Level filtering is off.</p>
            )}
            {search.hero && heroes.isSuccess && !selected && (
              <p role="status">That hero is not in your roster. Level filtering is off.</p>
            )}
            <LearningRoom
              key={hero ? `${hero.id}:${hero.level ?? "unknown"}` : "no-hero"}
              roomEntrance={
                <Link
                  to="/app/map"
                  search={{ hero: search.hero }}
                  viewTransition
                  className="lodge-map-entrance"
                  aria-label="Map Table"
                  title="Map Table"
                >
                  <svg
                    className="lodge-map-trace"
                    width="1536"
                    height="1024"
                    viewBox="0 0 1536 1024"
                    aria-hidden="true"
                  >
                    <path
                      vectorEffect="non-scaling-stroke"
                      d="M 838 676 C 851 680 859 674 876 666 L 1146 529 C 1154 525 1165 525 1177 530 L 1265 543 Q 1380 553 1459 567 L 1536 575 L 1536 675 Q 1523 693 1536 709 L 1479 726 Q 1436 737 1405 757 L 1374 786 L 1360 801 Q 1315 793 1270 780 L 1229 770 Q 1217 766 1203 761 L 1162 753 Q 1134 744 1114 739 L 1073 727 L 1031 720 Q 1006 711 982 707 L 941 697 Q 906 689 874 690 Q 853 688 838 676 Z"
                    />
                  </svg>
                </Link>
              }
              hero={hero}
              classSlug={classSlug}
              spell={search.spell}
              onClassChange={(next) => go({ class: next })}
              onOpenSpell={(spell) => go({ class: classSlug, spell })}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
