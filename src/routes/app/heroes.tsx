import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  Gem,
  Heart,
  Layers,
  ListChecks,
  Pin,
  Plus,
  Scale,
  Search,
  Shield,
  SlidersHorizontal,
  Swords,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { z } from "zod";

import { AppShell } from "@/components/eclipse/AppShell";
import { EquipmentGaps } from "@/components/eclipse/EquipmentGaps";
import { HeroAvatar } from "@/components/eclipse/HeroAvatar";
import { HeroNotes } from "@/components/eclipse/HeroNotes";
import { PersonalJourney } from "@/components/eclipse/PersonalJourney";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArmoryLoading, CharacterArmory } from "@/components/wow/CharacterArmory";
import { loadPinnedHeroIds, sortHeroesByPins, togglePinnedHero } from "@/lib/eclipse-pins";
import { listMyHeroes, refreshHero, removeHero } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";

const searchSchema = z.object({
  hero: z.string().uuid().optional().catch(undefined),
  view: z.enum(["armory", "optimize", "journey"]).optional().catch(undefined),
});

export const Route = createFileRoute("/app/heroes")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Heroes — Forever Armory" }] }),
  component: MyHeroes,
});

function MyHeroes() {
  const { journey } = Route.useRouteContext();
  const { hero: heroParam, view = "armory" } = Route.useSearch();
  const navigate = useNavigate({ from: "/app/heroes" });
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useServerFn(listMyHeroes);
  const runRefresh = useServerFn(refreshHero);
  const runRemove = useServerFn(removeHero);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const rosterTitle = useRef<HTMLHeadingElement>(null);
  const rosterSearch = useRef<HTMLInputElement>(null);
  useEffect(() => setPinnedIds(loadPinnedHeroIds()), []);

  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => list(),
    staleTime: 30_000,
  });
  const rosterAll = sortHeroesByPins(rosterQuery.data ?? [], pinnedIds);
  const filterQ = filter.trim().toLowerCase();
  const filterParts = filterQ ? filterQ.split(/\s+/) : [];
  const roster = rosterAll.filter((hero) => {
    const text = [hero.firstName, hero.lastName, hero.className, hero.race, hero.realm]
      .join(" ")
      .toLowerCase();
    return filterParts.every((part) => text.includes(part));
  });
  const selected =
    rosterAll.find((h) => h.id === heroParam) ?? rosterAll.find((h) => h.isPrimary) ?? rosterAll[0];
  const selectedId = selected?.id;
  const selectedIndex = rosterAll.findIndex((hero) => hero.id === selectedId);

  function cycleHero(direction: -1 | 1) {
    if (selectedIndex < 0 || rosterAll.length < 2) return;
    const next = rosterAll[(selectedIndex + direction + rosterAll.length) % rosterAll.length];
    if (next) void navigate({ search: (previous) => ({ ...previous, hero: next.id }) });
  }

  useEffect(() => {
    if (selectedId && selectedId !== heroParam) {
      void navigate({
        search: (previous) => ({ ...previous, hero: selectedId }),
        replace: true,
      });
    }
  }, [selectedId, heroParam, navigate]);

  const armoryQuery = useQuery({
    queryKey: ["hero-armory", selectedId],
    queryFn: () => runRefresh({ data: { heroId: selectedId! } }),
    enabled: Boolean(selected) && view !== "journey",
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const armory = armoryQuery.data?.ok ? armoryQuery.data : null;

  async function refreshSelectedHero(heroId: string) {
    const refreshed = await runRefresh({ data: { heroId } });
    if (!refreshed.ok) return refreshed.message;
    if (refreshed.source !== "blizzard") return "Live character data is currently unavailable.";
    const queryKey = ["hero-armory", heroId];
    await queryClient.cancelQueries({ queryKey, exact: true });
    queryClient.setQueryData(queryKey, (previous: typeof armoryQuery.data) => ({
      ...refreshed,
      character: {
        ...refreshed.character,
        professions:
          refreshed.character.professions ??
          (previous?.ok ? previous.character.professions : undefined),
      },
    }));
    queryClient.setQueryData<Hero[]>(["my-heroes"], (roster) =>
      roster?.map((hero) => (hero.id === heroId ? refreshed.hero : hero)),
    );
    void queryClient.invalidateQueries({ queryKey: ["intel-hero-ctx", heroId] });
    return undefined;
  }

  function changeRosterOpen(open: boolean) {
    setRosterOpen(open);
    setEditing(false);
    setConfirmId(null);
    setActionError(null);
    setFilter("");
  }

  async function handleRemove(hero: Hero) {
    if (confirmId !== hero.id) {
      setConfirmId(hero.id);
      return;
    }
    setRemovingId(hero.id);
    setActionError(null);
    try {
      const result = await runRemove({ data: { heroId: hero.id } });
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setConfirmId(null);
      queryClient.removeQueries({ queryKey: ["hero-armory", hero.id] });
      await queryClient.invalidateQueries({ queryKey: ["my-heroes"] });
      await router.invalidate();
      if (result.remainingCount === 0) {
        await navigate({ to: "/onboarding/hero", viewTransition: true });
      }
    } catch {
      setActionError("Could not remove that hero. Try again.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <AppShell profile={journey.profile} active="heroes" wide>
      <div className="heroes-page lodge-armory">
        <header className="hero-workspace-header">
          <div className="armory-masthead heroes-heading" data-scene="armory">
            <div className="armory-masthead-title">
              <span className="armory-masthead-icon" aria-hidden="true">
                <Shield />
              </span>
              <h1>Heroes</h1>
            </div>
            <div className="hero-switcher">
              {rosterAll.length > 1 && (
                <button
                  className="armory-action"
                  type="button"
                  aria-label="Previous hero"
                  onClick={() => cycleHero(-1)}
                >
                  <ChevronLeft size={17} aria-hidden />
                </button>
              )}
              <Dialog open={rosterOpen} onOpenChange={changeRosterOpen}>
                <DialogTrigger asChild>
                  <button type="button" className="roster-trigger">
                    <UsersRound size={17} aria-hidden />
                    <span>My Roster</span>
                    <ChevronDown size={14} className="roster-trigger-chevron" aria-hidden />
                  </button>
                </DialogTrigger>
                <DialogContent
                  variant="sheet"
                  className="rebirth-roster-sheet"
                  onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    rosterTitle.current?.focus();
                  }}
                >
                  <header className="roster-header">
                    <DialogTitle ref={rosterTitle} tabIndex={-1}>
                      My Roster
                    </DialogTitle>
                    <DialogDescription>
                      {rosterQuery.isSuccess &&
                        `${rosterAll.length} saved ${rosterAll.length === 1 ? "hero" : "heroes"} · `}
                      {editing ? "Manage saved heroes." : "Choose a hero to open their armory."}
                    </DialogDescription>
                  </header>
                  {rosterAll.length > 1 && (
                    <div className="roster-search">
                      <Search size={16} aria-hidden />
                      <input
                        ref={rosterSearch}
                        type="search"
                        aria-label="Search roster"
                        placeholder="Search by name, race or class"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                      />
                      {filter && (
                        <button
                          type="button"
                          aria-label="Clear roster search"
                          onClick={() => {
                            setFilter("");
                            rosterSearch.current?.focus();
                          }}
                        >
                          <X size={15} aria-hidden />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="roster-body">
                    {roster.length > 0 && (
                      <ul className="roster-list">
                        {roster.map((hero) => (
                          <li
                            key={hero.id}
                            className="roster-card"
                            data-current={hero.id === selectedId}
                            data-faction={hero.faction?.toLowerCase()}
                          >
                            <div className="roster-entry">
                              <button
                                type="button"
                                className="roster-select"
                                aria-current={hero.id === selectedId ? "true" : undefined}
                                onClick={() => {
                                  void navigate({
                                    search: (previous) => ({ ...previous, hero: hero.id }),
                                  });
                                  changeRosterOpen(false);
                                }}
                                disabled={editing}
                              >
                                <HeroAvatar
                                  url={hero.avatarUrl ?? hero.renderUrl}
                                  name={hero.firstName}
                                  faction={hero.faction}
                                  size="md"
                                  className="roster-avatar"
                                />
                                <span className="roster-identity">
                                  <strong>
                                    {hero.firstName} {hero.lastName}
                                  </strong>
                                  <small>
                                    {[hero.race, hero.className, hero.realm]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </small>
                                  {hero.isPrimary && (
                                    <span className="roster-primary">Primary hero</span>
                                  )}
                                </span>
                                {hero.level != null && (
                                  <span className="roster-level">
                                    <small>Level</small> {hero.level}
                                  </span>
                                )}
                                {hero.id === selectedId && (
                                  <Check className="roster-current-icon" size={16} aria-hidden />
                                )}
                              </button>
                              {editing ? (
                                <button
                                  className="roster-icon-button roster-remove"
                                  type="button"
                                  aria-label={`Remove ${hero.firstName}`}
                                  onClick={() => {
                                    setActionError(null);
                                    setConfirmId(confirmId === hero.id ? null : hero.id);
                                  }}
                                  disabled={Boolean(removingId)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              ) : (
                                <button
                                  className="roster-icon-button"
                                  type="button"
                                  aria-pressed={pinnedIds.includes(hero.id)}
                                  aria-label={`${pinnedIds.includes(hero.id) ? "Unpin" : "Pin"} ${hero.firstName}`}
                                  onClick={() => setPinnedIds(togglePinnedHero(hero.id))}
                                >
                                  <Pin size={16} />
                                </button>
                              )}
                            </div>
                            {editing && confirmId === hero.id && (
                              <div className="roster-confirm">
                                <p>
                                  Remove {hero.firstName} {hero.lastName} from your roster?
                                </p>
                                <div>
                                  <button
                                    type="button"
                                    disabled={Boolean(removingId)}
                                    onClick={() => setConfirmId(null)}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    className="roster-remove"
                                    disabled={Boolean(removingId)}
                                    onClick={() => void handleRemove(hero)}
                                  >
                                    {removingId === hero.id ? "Removing…" : "Remove hero"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {roster.length === 0 && (
                      <div className="roster-empty" role="status">
                        <UsersRound size={23} aria-hidden />
                        <p>
                          {rosterQuery.isPending
                            ? "Loading roster…"
                            : rosterQuery.isError
                              ? "Couldn’t load your roster."
                              : filterQ
                                ? "No heroes match this search."
                                : "Your roster is empty."}
                        </p>
                        {rosterQuery.isError && (
                          <button type="button" onClick={() => void rosterQuery.refetch()}>
                            Try again
                          </button>
                        )}
                        {!rosterQuery.isError && filterQ && (
                          <button type="button" onClick={() => setFilter("")}>
                            Clear search
                          </button>
                        )}
                      </div>
                    )}
                    {actionError && (
                      <p className="roster-action-error" role="alert">
                        {actionError}
                      </p>
                    )}
                  </div>
                  <div className="roster-footer">
                    <Link
                      to="/onboarding/hero"
                      className="roster-add"
                      onClick={() => changeRosterOpen(false)}
                    >
                      <Plus size={16} />
                      Add hero
                    </Link>
                    {rosterAll.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(!editing);
                          setConfirmId(null);
                          setActionError(null);
                        }}
                      >
                        {editing ? "Done" : "Manage roster"}
                      </button>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
              {rosterAll.length > 1 && (
                <button
                  className="armory-action"
                  type="button"
                  aria-label="Next hero"
                  onClick={() => cycleHero(1)}
                >
                  <ChevronRight size={17} aria-hidden />
                </button>
              )}
            </div>
          </div>
          {selected && (
            <nav className="hero-views" aria-label="Hero sections">
              <Link
                to="/app/heroes"
                search={{ hero: selected.id, view: "armory" }}
                data-active={view === "armory"}
                aria-current={view === "armory" ? "page" : undefined}
              >
                <Shield size={15} />
                Armory
              </Link>
              <Link
                to="/app/heroes"
                search={{ hero: selected.id, view: "optimize" }}
                data-active={view === "optimize"}
                aria-current={view === "optimize" ? "page" : undefined}
              >
                <SlidersHorizontal size={15} />
                Optimize
              </Link>
              <Link to="/app/intelligence" search={{ hero: selected.id, tab: "talents" }}>
                <BookOpen size={15} />
                Talents
              </Link>
              <Link
                to="/app/heroes"
                search={{ hero: selected.id, view: "journey" }}
                data-active={view === "journey"}
                aria-current={view === "journey" ? "page" : undefined}
              >
                <Flag size={15} />
                Journey
              </Link>
            </nav>
          )}
        </header>

        {rosterQuery.isPending && <ArmoryLoading />}
        {rosterQuery.isError && (
          <div role="status" className="heroes-message">
            Couldn’t load your roster.{" "}
            <button type="button" onClick={() => void rosterQuery.refetch()}>
              Try again
            </button>
          </div>
        )}
        {rosterQuery.isSuccess && !selected && (
          <div className="heroes-message">
            Add a character to open your armory. <Link to="/onboarding/hero">Choose a hero</Link>
          </div>
        )}

        {selected && (
          <>
            {view === "armory" && (
              <>
                {armory ? (
                  <CharacterArmory
                    key={selected.id}
                    character={armory.character}
                    source={armory.source}
                    catalog
                    fetching={armoryQuery.isFetching}
                    onRefresh={() => refreshSelectedHero(selected.id)}
                  />
                ) : armoryQuery.isPending ? (
                  <ArmoryLoading />
                ) : (
                  <div role="status" className="heroes-message">
                    {armoryQuery.data?.ok === false
                      ? armoryQuery.data.message
                      : "The character sheet couldn’t load."}{" "}
                    <button type="button" onClick={() => void armoryQuery.refetch()}>
                      Try again
                    </button>
                  </div>
                )}
              </>
            )}

            {view === "optimize" && (
              <div className="hero-secondary" key={selected.id}>
                <div className="hero-context-title">
                  <p className="armory-eyebrow">
                    {selected.firstName} {selected.lastName}
                  </p>
                  <h2>Gear planning</h2>
                </div>
                <div className="hero-tool-list">
                  {(
                    [
                      ["bis", Gem, "Best in slot"],
                      ["gaps", ListChecks, "Upgrade analysis"],
                      ["gear", Shield, "Gear sets"],
                      ["sets", Layers, "Item sets"],
                      ["wishlist", Heart, "Gear wishlist"],
                      ["spellbook", BookOpen, "Class spellbook"],
                      ["items", Swords, "Item explorer"],
                    ] as const
                  ).map(([tab, Icon, label]) => (
                    <Link key={tab} to="/app/intelligence" search={{ hero: selected.id, tab }}>
                      <Icon size={17} aria-hidden />
                      <span>{label}</span>
                      <ChevronRight size={15} aria-hidden />
                    </Link>
                  ))}
                  <Link to="/app/compare">
                    <Scale size={17} aria-hidden />
                    <span>Compare heroes</span>
                    <ChevronRight size={15} aria-hidden />
                  </Link>
                </div>
                {armory && <EquipmentGaps items={armory.character.items} />}
              </div>
            )}

            {view === "journey" && (
              <div key={selected.id} className="hero-secondary">
                <div className="hero-context-title">
                  <p className="armory-eyebrow">
                    {selected.firstName} {selected.lastName}
                  </p>
                  <h2>Journey</h2>
                </div>
                <PersonalJourney heroId={selected.id} heroName={selected.firstName} />
                <HeroNotes heroId={selected.id} />
                <Link
                  className="armory-text-action"
                  to="/app/intelligence"
                  search={{ hero: selected.id, tab: "progression" }}
                >
                  View progression <ArrowUpRight size={15} />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
