import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Pencil, Pin, Plus, Sparkles, Trash2, X } from "lucide-react";
import { z } from "zod";

import { ArmoryTools } from "@/components/eclipse/ArmoryTools";
import { BiSSummaryWidget } from "@/components/eclipse/BiSPanel";
import { EquipmentGaps } from "@/components/eclipse/EquipmentGaps";
import { HeroAvatar } from "@/components/eclipse/HeroAvatar";
import { HeroNotes } from "@/components/eclipse/HeroNotes";
import { HeroQuickStats } from "@/components/eclipse/HeroQuickStats";
import { PersonalJourney } from "@/components/eclipse/PersonalJourney";
import { AppTabs } from "@/components/journey/AppTabs";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import { Button } from "@/components/ui/button";
import { ArmoryLoading, CharacterArmory } from "@/components/wow/CharacterArmory";
import { loadPinnedHeroIds, sortHeroesByPins, togglePinnedHero } from "@/lib/eclipse-pins";
import { listMyHeroes, refreshHero, removeHero } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  hero: z.string().uuid().optional(),
});

export const Route = createFileRoute("/app/heroes")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "My Heroes — Forever Armory Eclipse" }] }),
  component: MyHeroes,
});

function MyHeroes() {
  const { journey } = Route.useRouteContext();
  const { hero: heroParam } = Route.useSearch();
  const navigate = useNavigate({ from: "/app/heroes" });
  const router = useRouter();
  const queryClient = useQueryClient();

  const list = useServerFn(listMyHeroes);
  const runRemove = useServerFn(removeHero);
  const runRefresh = useServerFn(refreshHero);

  const [editing, setEditing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setPinnedIds(loadPinnedHeroIds());
  }, []);

  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => list(),
    staleTime: 1000 * 30,
  });

  const rosterAll = sortHeroesByPins(rosterQuery.data ?? [], pinnedIds);
  const filterQ = filter.trim().toLowerCase();
  const roster = filterQ
    ? rosterAll.filter((h) => {
        const blob = `${h.firstName} ${h.lastName} ${h.className ?? ""} ${h.race ?? ""}`.toLowerCase();
        return blob.includes(filterQ);
      })
    : rosterAll;
  const selected =
    rosterAll.find((h) => h.id === heroParam) ??
    rosterAll.find((h) => h.isPrimary) ??
    rosterAll[0] ??
    null;

  useEffect(() => {
    if (!rosterQuery.isSuccess || rosterAll.length === 0) return;
    if (selected && selected.id !== heroParam) {
      navigate({ search: { hero: selected.id }, replace: true });
    }
  }, [rosterQuery.isSuccess, rosterAll.length, selected, heroParam, navigate]);

  const armoryQuery = useQuery({
    queryKey: ["hero-armory", selected?.id],
    queryFn: () => runRefresh({ data: { heroId: selected!.id } }),
    enabled: !!selected && !editing,
    // Keep armory sheets current after deploy / PWA resume; never invent stale gear.
    staleTime: 1000 * 20,
    refetchOnMount: "always",
    retry: false,
  });

  function selectHero(hero: Hero) {
    setConfirmId(null);
    setActionError(null);
    navigate({ search: { hero: hero.id }, replace: true });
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
      await queryClient.invalidateQueries({ queryKey: ["my-heroes"] });
      await router.invalidate();

      if (result.remainingCount === 0) {
        await navigate({ to: "/onboarding/hero", viewTransition: true });
        return;
      }

      const next = roster.find((h) => h.id !== hero.id);
      if (next) {
        await navigate({ search: { hero: next.id }, replace: true });
      }
    } catch (error) {
      console.error("Remove hero failed", error);
      setActionError("Could not remove that hero. Try again.");
    } finally {
      setRemovingId(null);
    }
  }

  const armory = armoryQuery.data?.ok ? armoryQuery.data : null;

  return (
    <main className="eclipse-shell eclipse-root flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-background">
      <JourneyTopBar profile={journey.profile} />

      <div className="eclipse-topbar relative shrink-0 border-t-0">
        {(rosterAll.length > 4 || filter) && (
          <div className="mx-auto w-full px-2 pb-1 pt-1">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter heroes…"
              aria-label="Filter heroes"
              className="h-9 w-full rounded-lg border border-border/60 bg-background/70 px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
            />
          </div>
        )}
        <div className="mx-auto flex w-full items-center gap-2 py-0.5">
          <div className="min-w-0 flex-1 overflow-x-auto">
            <div className="flex w-max items-center gap-1.5 px-1 py-0.5">
              {rosterQuery.isLoading && (
                <span className="px-2 text-xs text-muted-foreground">Loading roster…</span>
              )}
              {roster.map((hero) => (
                <HeroChip
                  key={hero.id}
                  hero={hero}
                  selected={selected?.id === hero.id}
                  editing={editing}
                  confirming={confirmId === hero.id}
                  busy={removingId === hero.id}
                  pinned={pinnedIds.includes(hero.id)}
                  onSelect={() => selectHero(hero)}
                  onPin={() => setPinnedIds(togglePinnedHero(hero.id))}
                  onRemove={() => handleRemove(hero)}
                  onCancelConfirm={() => setConfirmId(null)}
                />
              ))}
              {rosterQuery.isSuccess && roster.length === 0 && (
                <span className="px-2 text-xs text-muted-foreground">No heroes yet</span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant={editing ? "secondary" : "ghost"}
              size="sm"
              className="h-11 min-w-11 px-2"
              aria-pressed={editing}
              aria-label={editing ? "Done editing" : "Edit roster"}
              onClick={() => {
                setEditing((v) => !v);
                setConfirmId(null);
                setActionError(null);
              }}
            >
              {editing ? <Check className="size-3.5" /> : <Pencil className="size-3.5" />}
              <span className="hidden sm:inline">{editing ? "Done" : "Edit"}</span>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-11 min-w-11 px-2"
              aria-label="Add another hero"
            >
              <Link to="/onboarding/hero" viewTransition>
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">Add</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="empty:hidden">
        {actionError && (
          <p className="border-b border-destructive/30 bg-destructive/10 px-3 py-1.5 text-center text-xs text-destructive">
            {actionError}
          </p>
        )}
      </div>

      <div className="hero-scroll armory-scroll relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto pt-1.5 sm:pt-2">
        <div className="mx-auto h-full w-full">
          {editing && (
            <div className="panel-ascended mx-auto flex max-w-md flex-col items-center gap-2 px-4 py-6 text-center">
              <Pencil className="size-5 text-primary" aria-hidden />
              <p className="text-sm font-medium text-foreground">Editing your roster</p>
              <p className="text-xs text-muted-foreground">
                Tap the trash icon on a hero to remove them. Tap Done when finished.
              </p>
            </div>
          )}

          {!editing && !selected && rosterQuery.isSuccess && (
            <div className="panel-ascended mx-auto mt-8 flex max-w-md flex-col items-center gap-3 px-5 py-8 text-center">
              <Sparkles className="size-6 text-primary" aria-hidden />
              <p className="text-sm font-medium">No heroes on your journey yet</p>
              <Button asChild variant="hero" size="sm">
                <Link to="/onboarding/hero" viewTransition>
                  <Plus />
                  Choose Your Hero
                </Link>
              </Button>
            </div>
          )}

          {!editing && !selected && rosterQuery.isError && (
            <p
              role="status"
              className="panel mx-auto max-w-md px-5 py-6 text-center text-sm text-destructive"
            >
              Your roster couldn&apos;t load. Try reopening Heroes.
            </p>
          )}

          {!editing && selected && armoryQuery.isFetching && !armory && <ArmoryLoading />}

          {!editing &&
            selected &&
            !armory &&
            (armoryQuery.isError || armoryQuery.data?.ok === false) && (
              <div
                role="status"
                className="panel mx-auto mt-8 max-w-md px-5 py-6 text-center text-sm text-destructive"
              >
                {armoryQuery.data?.ok === false
                  ? armoryQuery.data.message
                  : "The armory didn't answer. Try selecting a hero again."}
              </div>
            )}

          {!editing && armory && selected && (
            <div className="space-y-2">
              <div className="px-1">
                <HeroQuickStats hero={selected} />
              </div>
              <div className="eclipse-chip-row px-1">
                <Link
                  to="/app/intelligence"
                  search={{ tab: "overview", hero: selected.id }}
                  viewTransition
                  className="eclipse-chip pressable"
                >
                  Intelligence
                </Link>
                <Link
                  to="/app/intelligence"
                  search={{ tab: "talents", hero: selected.id }}
                  viewTransition
                  className="eclipse-chip pressable"
                >
                  Talents
                </Link>
                <Link
                  to="/app/intelligence"
                  search={{ tab: "gear", hero: selected.id }}
                  viewTransition
                  className="eclipse-chip pressable"
                >
                  Gear intel
                </Link>
                <Link to="/app/compare" viewTransition className="eclipse-chip pressable">
                  Compare
                </Link>
                <Link
                  to="/app/intelligence"
                  search={{ tab: "foreverdb", hero: selected.id }}
                  viewTransition
                  className="eclipse-chip pressable"
                >
                  ForeverDB BiS
                </Link>
                <Link
                  to="/app/items"
                  viewTransition
                  className="eclipse-chip pressable"
                >
                  Item Explorer
                </Link>
              </div>

              {selected.className && selected.spec && (
                <div className="px-1">
                  <BiSSummaryWidget
                    className={selected.className}
                    spec={selected.spec}
                    level={selected.level}
                  />
                </div>
              )}

              <ArmoryTools
                firstName={selected.firstName}
                lastName={selected.lastName}
                className={selected.className}
                level={selected.level}
                itemLevel={selected.itemLevel}
                realm={selected.realm}
              />
              <HeroNotes heroId={selected.id} />
              <EquipmentGaps items={armory.character.items} />
              <PersonalJourney heroId={selected.id} heroName={selected.firstName} />
              <CharacterArmory
                key={selected.id}
                character={armory.character}
                source={armory.source}
              />
            </div>
          )}
        </div>
      </div>

      <AppTabs active="heroes" />
    </main>
  );
}

function HeroChip({
  hero,
  selected,
  editing,
  confirming,
  busy,
  pinned,
  onSelect,
  onPin,
  onRemove,
  onCancelConfirm,
}: {
  hero: Hero;
  selected: boolean;
  editing: boolean;
  confirming: boolean;
  busy: boolean;
  pinned: boolean;
  onSelect: () => void;
  onPin: () => void;
  onRemove: () => void;
  onCancelConfirm: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-xl border p-1 transition-colors",
        selected && !editing
          ? "border-primary/70 bg-primary/10 shadow-glow"
          : "border-border/60 bg-background/60",
        confirming && "border-destructive/60 bg-destructive/10",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        disabled={editing && confirming}
        className="pressable flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2 text-left"
        aria-current={selected ? "true" : undefined}
      >
        <HeroAvatar
          url={hero.avatarUrl ?? hero.renderUrl}
          faction={hero.faction}
          name={hero.firstName}
          size="sm"
          className="rounded-lg"
        />
        <span className="min-w-0">
          <span className="block max-w-[7rem] truncate text-xs font-semibold text-foreground sm:max-w-[9rem]">
            {hero.firstName}
          </span>
          <span className="block max-w-[7rem] truncate text-[10px] text-muted-foreground sm:max-w-[9rem]">
            {hero.className ?? hero.lastName}
          </span>
        </span>
      </button>

      {!editing && (
        <button
          type="button"
          onClick={onPin}
          aria-label={pinned ? `Unpin ${hero.firstName}` : `Pin ${hero.firstName}`}
          aria-pressed={pinned}
          className={cn(
            "pressable flex size-9 items-center justify-center rounded-lg",
            pinned ? "text-primary" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Pin className={cn("size-3.5", pinned && "fill-current")} aria-hidden />
        </button>
      )}

      {editing && (
        <div className="flex items-center gap-0.5 pr-0.5">
          {confirming ? (
            <>
              <button
                type="button"
                onClick={onRemove}
                disabled={busy}
                aria-label={`Confirm remove ${hero.firstName}`}
                className="pressable flex size-11 items-center justify-center rounded-lg border border-destructive/50 bg-destructive/15 text-destructive"
              >
                {busy ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onCancelConfirm}
                disabled={busy}
                aria-label="Cancel remove"
                className="pressable flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-background/80"
              >
                <X className="size-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${hero.firstName}`}
              className="pressable flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
