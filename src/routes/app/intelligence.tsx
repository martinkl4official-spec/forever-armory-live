import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  Copy,
  Loader2,
  Sparkles,
  Swords,
  Trash2,
} from "lucide-react";
import { z } from "zod";

import { AppTabs } from "@/components/journey/AppTabs";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import { TalentCalculator } from "@/components/intelligence/TalentCalculator";
import { WowheadItemLink } from "@/components/intelligence/WowheadItemLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteGearSet,
  deleteTalentBuild,
  getHeroIntelligenceContext,
  getIntelProviders,
  getTalentClassData,
  listMyGearSets,
  listMyTalentBuilds,
  saveGearSet,
  saveTalentBuild,
  setTalentBuildShare,
  type GearSetDto,
  type TalentBuildDto,
} from "@/lib/intelligence.functions";
import type { TalentAllocation, ForeverClassSlug } from "@/lib/intelligence/types";
import {
  classNameToSlug,
  FOREVER_CLASS_SLUGS,
  talentPointsForLevel,
} from "@/lib/intelligence/types";
import { totalPointsSpent } from "@/lib/intelligence/talent-rules";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import { ensureWowheadPower } from "@/lib/intelligence/wowhead";
import { cn } from "@/lib/utils";
import type { EquippedItem } from "@/lib/wow-types";

const searchSchema = z.object({
  tab: z.enum(["overview", "talents", "gear", "builds"]).catch("overview"),
  hero: z.string().uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/app/intelligence")({
  beforeLoad: () => guardJourney(["app"]),
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Intelligence — WoW Forever" }] }),
  component: IntelligencePage,
});

type IntelTab = z.infer<typeof searchSchema>["tab"];

const TABS: { id: IntelTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "talents", label: "Talents" },
  { id: "gear", label: "Gear" },
  { id: "builds", label: "Build Library" },
];

function IntelligencePage() {
  const { journey } = Route.useRouteContext();
  const { tab, hero: heroParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();

  const listHeroes = useServerFn(listMyHeroes);
  const loadProviders = useServerFn(getIntelProviders);
  const loadHeroCtx = useServerFn(getHeroIntelligenceContext);
  const loadTalentData = useServerFn(getTalentClassData);
  const loadTalentBuilds = useServerFn(listMyTalentBuilds);
  const loadGearSets = useServerFn(listMyGearSets);
  const runSaveTalent = useServerFn(saveTalentBuild);
  const runDeleteTalent = useServerFn(deleteTalentBuild);
  const runShareTalent = useServerFn(setTalentBuildShare);
  const runSaveGear = useServerFn(saveGearSet);
  const runDeleteGear = useServerFn(deleteGearSet);

  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => listHeroes(),
  });
  const roster = rosterQuery.data ?? [];
  const selectedHero =
    roster.find((h) => h.id === heroParam) ?? roster.find((h) => h.isPrimary) ?? roster[0] ?? null;

  useEffect(() => {
    if (!selectedHero) return;
    if (heroParam === selectedHero.id) return;
    void navigate({ search: (prev) => ({ ...prev, hero: selectedHero.id }), replace: true });
  }, [selectedHero, heroParam, navigate]);

  const providersQuery = useQuery({
    queryKey: ["intel-providers"],
    queryFn: () => loadProviders(),
  });

  const heroCtxQuery = useQuery({
    queryKey: ["intel-hero-ctx", selectedHero?.id],
    enabled: Boolean(selectedHero?.id),
    queryFn: () => loadHeroCtx({ data: { heroId: selectedHero!.id } }),
  });

  const classSlug: ForeverClassSlug =
    heroCtxQuery.data && "classSlug" in heroCtxQuery.data && heroCtxQuery.data.classSlug
      ? heroCtxQuery.data.classSlug
      : classNameToSlug(selectedHero?.className ?? "") ?? "warrior";

  const level =
    heroCtxQuery.data && "character" in heroCtxQuery.data && heroCtxQuery.data.character?.level
      ? heroCtxQuery.data.character.level
      : (selectedHero?.level ?? 60);

  const [manualClass, setManualClass] = useState<ForeverClassSlug | null>(null);
  const effectiveClass = manualClass ?? classSlug;

  const talentDataQuery = useQuery({
    queryKey: ["intel-talent-data", effectiveClass],
    queryFn: () => loadTalentData({ data: { classSlug: effectiveClass } }),
  });

  const [allocation, setAllocation] = useState<TalentAllocation>({});
  const [buildName, setBuildName] = useState("My build");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [compareItemId, setCompareItemId] = useState<number | "">("");
  const [selectedSlot, setSelectedSlot] = useState<EquippedItem | null>(null);

  const buildsQuery = useQuery({
    queryKey: ["intel-talent-builds"],
    queryFn: () => loadTalentBuilds(),
  });
  const gearSetsQuery = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => loadGearSets(),
  });

  useEffect(() => {
    ensureWowheadPower();
  }, [tab]);

  const equipped = heroCtxQuery.data && "character" in heroCtxQuery.data
    ? (heroCtxQuery.data.character?.items ?? [])
    : [];

  const liveTalents =
    heroCtxQuery.data && "liveTalents" in heroCtxQuery.data
      ? heroCtxQuery.data.liveTalents
      : null;

  const points = useMemo(() => {
    return {
      spent: totalPointsSpent(allocation),
      available: talentPointsForLevel(level),
    };
  }, [allocation, level]);

  async function saveCurrentTalentBuild(duplicate = false) {
    setBusy("save-talent");
    setMessage(null);
    const res = await runSaveTalent({
      data: {
        name: duplicate ? `${buildName} copy` : buildName,
        classSlug: effectiveClass,
        levelCap: level,
        allocation,
        activity: "custom",
        heroId: selectedHero?.id ?? null,
      },
    });
    setBusy(null);
    if (!res.ok) {
      setMessage(res.message);
      return;
    }
    setMessage("Talent build saved.");
    await queryClient.invalidateQueries({ queryKey: ["intel-talent-builds"] });
  }

  async function createTargetFromEquipped() {
    if (!equipped.length) {
      setMessage("No equipped items to capture.");
      return;
    }
    setBusy("gear-set");
    const slots: GearSetDto["slots"] = {};
    for (const item of equipped) {
      const entry: GearSetDto["slots"][string] = {
        itemId: item.id,
        itemName: item.name,
        obtained: true,
      };
      if (item.iconUrl) entry.iconUrl = item.iconUrl;
      slots[item.slot] = entry;
    }
    const res = await runSaveGear({
      data: {
        name: `${selectedHero?.firstName ?? "Hero"} target set`,
        activity: "custom",
        slots,
        heroId: selectedHero?.id ?? null,
      },
    });
    setBusy(null);
    setMessage(res.ok ? "Target gear set created from current equipment." : res.message);
    await queryClient.invalidateQueries({ queryKey: ["intel-gear-sets"] });
  }

  function setTab(next: IntelTab) {
    void navigate({ search: (prev) => ({ ...prev, tab: next }) });
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <JourneyTopBar profile={journey.profile} />
      <AppTabs active="intelligence" />

      <main className="intel-shell mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 sm:px-6">
        <header className="panel-ascended rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                Project Azeroth
              </p>
              <h1 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">
                Intelligence
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Forever talent planning, gear tracking, and personal build library — powered by
                Blizzard, Talents Forever, and Wowhead. ForeverDB activates when configured.
              </p>
            </div>
            <Sparkles className="size-6 text-gold" aria-hidden />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <label className="text-xs text-muted-foreground">
              Hero
              <select
                className="mt-1 block min-w-[12rem] rounded-lg border border-border/70 bg-background px-3 py-2 text-sm text-foreground"
                value={selectedHero?.id ?? ""}
                onChange={(e) =>
                  void navigate({
                    search: (prev) => ({
                      ...prev,
                      hero: e.target.value || undefined,
                    }),
                  })
                }
              >
                {roster.length === 0 && <option value="">No saved heroes</option>}
                {roster.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.firstName} {h.lastName}
                    {h.className ? ` · ${h.className}` : ""}
                  </option>
                ))}
              </select>
            </label>
            {roster.length === 0 && (
              <Link
                to="/onboarding/hero"
                className="pressable self-end rounded-lg bg-gold px-3 py-2 text-sm font-bold text-primary-foreground"
              >
                Add a hero
              </Link>
            )}
          </div>
        </header>

        <nav
          aria-label="Intelligence sections"
          className="flex gap-1 overflow-x-auto rounded-xl border border-border/50 bg-background/50 p-1"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "pressable shrink-0 rounded-lg px-3 py-2 text-sm font-semibold",
                tab === t.id
                  ? "bg-gold text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {message && (
          <p className="rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-sm text-foreground">
            {message}
          </p>
        )}

        {tab === "overview" && (
          <section className="grid gap-4 md:grid-cols-2">
            <div className="panel-ascended rounded-2xl p-4">
              <h2 className="font-semibold text-gold">Providers</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {(providersQuery.data?.providers ?? []).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border/40 px-3 py-2"
                  >
                    <span>
                      <span className="font-medium text-foreground">{p.label}</span>
                      {p.detail && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">{p.detail}</span>
                      )}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-xs font-semibold uppercase",
                        p.status === "available" && "text-emerald-400",
                        p.status === "unconfigured" && "text-amber-400",
                        p.status === "error" && "text-destructive",
                      )}
                    >
                      {p.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel-ascended rounded-2xl p-4">
              <h2 className="font-semibold text-gold">Hero context</h2>
              {!selectedHero && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Save a Forever hero to contextualize talents and gear.
                </p>
              )}
              {selectedHero && (
                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-foreground">
                    {selectedHero.firstName} {selectedHero.lastName}
                  </p>
                  <p className="text-muted-foreground">
                    {[selectedHero.className, selectedHero.spec, selectedHero.level && `Level ${selectedHero.level}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {liveTalents && (
                    <p className="text-xs text-muted-foreground">
                      Live talents:{" "}
                      {liveTalents.available
                        ? `${liveTalents.talents.length} ranks from Blizzard`
                        : liveTalents.rawNote ?? "Unavailable"}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button type="button" size="sm" onClick={() => setTab("talents")}>
                      Open talents
                    </Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => setTab("gear")}>
                      Open gear
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {tab === "talents" && (
          <section className="grid gap-4 lg:grid-cols-[1fr_18rem]">
            <div className="panel-ascended rounded-2xl p-4">
              <div className="mb-4 flex flex-wrap gap-3">
                <label className="text-xs text-muted-foreground">
                  Class
                  <select
                    className="mt-1 block rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
                    value={effectiveClass}
                    onChange={(e) => {
                      setManualClass(e.target.value as ForeverClassSlug);
                      setAllocation({});
                    }}
                  >
                    {FOREVER_CLASS_SLUGS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-muted-foreground">
                  Build name
                  <Input
                    className="mt-1"
                    value={buildName}
                    onChange={(e) => setBuildName(e.target.value)}
                  />
                </label>
              </div>

              {talentDataQuery.isLoading && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Loading Forever talent trees…
                </p>
              )}
              {talentDataQuery.data && (
                <TalentCalculator
                  data={talentDataQuery.data}
                  level={level}
                  allocation={allocation}
                  onChange={setAllocation}
                />
              )}
            </div>

            <aside className="space-y-3">
              <div className="panel-ascended rounded-2xl p-4">
                <p className="text-xs font-semibold tracking-wide text-gold uppercase">Actions</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {points.spent}/{points.available} points allocated
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  <Button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void saveCurrentTalentBuild(false)}
                  >
                    Save build
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={Boolean(busy)}
                    onClick={() => void saveCurrentTalentBuild(true)}
                  >
                    <Copy className="size-3.5" /> Duplicate save
                  </Button>
                </div>
              </div>

              {liveTalents?.available && (
                <div className="panel-ascended rounded-2xl p-4">
                  <p className="text-xs font-semibold tracking-wide text-gold uppercase">
                    Live talents
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {liveTalents.activeSpecName ?? "Active specialization"}
                  </p>
                  <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                    {liveTalents.talents.slice(0, 40).map((t) => (
                      <li key={`${t.name}-${t.rank}`}>
                        {t.name} · rank {t.rank}
                      </li>
                    ))}
                  </ul>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-3"
                    variant="secondary"
                    onClick={() => {
                      // Map live names onto calculator keys where possible
                      if (!talentDataQuery.data) return;
                      const next: TalentAllocation = {};
                      for (const tree of talentDataQuery.data.trees) {
                        for (const node of tree.talents) {
                          const hit = liveTalents.talents.find(
                            (t) => t.name.toLowerCase() === node.name.toLowerCase(),
                          );
                          if (hit) next[node.key] = Math.min(node.max, hit.rank);
                        }
                      }
                      setAllocation(next);
                      setMessage("Loaded matching live talent ranks into the calculator.");
                    }}
                  >
                    Load into calculator
                  </Button>
                </div>
              )}
            </aside>
          </section>
        )}

        {tab === "gear" && (
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="panel-ascended rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-gold">Equipped gear</h2>
                <Swords className="size-4 text-gold" aria-hidden />
              </div>
              {heroCtxQuery.isLoading && (
                <p className="mt-3 text-sm text-muted-foreground">Refreshing Blizzard equipment…</p>
              )}
              {!equipped.length && !heroCtxQuery.isLoading && (
                <p className="mt-3 text-sm text-muted-foreground">
                  No equipment loaded. Select a hero with Forever armory data.
                </p>
              )}
              <ul className="mt-3 space-y-2">
                {equipped.map((item) => (
                  <li key={`${item.slot}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => setSelectedSlot(item)}
                      className={cn(
                        "pressable flex w-full items-center gap-3 rounded-xl border border-border/50 px-3 py-2 text-left",
                        selectedSlot?.id === item.id && selectedSlot.slot === item.slot
                          ? "border-gold/70"
                          : "hover:border-border",
                      )}
                    >
                      {item.iconUrl ? (
                        <img src={item.iconUrl} alt="" className="size-10 rounded-md" />
                      ) : (
                        <span className="size-10 rounded-md bg-card" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {item.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {item.slotName}
                          {item.itemLevel != null ? ` · ilvl ${item.itemLevel}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                className="mt-4"
                variant="secondary"
                disabled={Boolean(busy) || !equipped.length}
                onClick={() => void createTargetFromEquipped()}
              >
                Save as personal target set
              </Button>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Personal targets are not BiS claims. ForeverDB BiS activates when configured.
              </p>
            </div>

            <div className="panel-ascended rounded-2xl p-4">
              <h2 className="font-semibold text-gold">Item detail & compare</h2>
              {selectedSlot ? (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="text-lg font-semibold text-foreground">{selectedSlot.name}</p>
                  <p className="text-muted-foreground">
                    {selectedSlot.slotName}
                    {selectedSlot.itemLevel != null ? ` · Item Level ${selectedSlot.itemLevel}` : ""}
                  </p>
                  <ul className="space-y-1 text-foreground/90">
                    {selectedSlot.stats.slice(0, 12).map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <p>
                    <WowheadItemLink itemId={selectedSlot.id} name="Open on Wowhead Forever" />
                  </p>
                  <label className="block text-xs text-muted-foreground">
                    Compare to item ID (factual id only — no invented stats)
                    <Input
                      className="mt-1"
                      inputMode="numeric"
                      value={compareItemId}
                      onChange={(e) =>
                        setCompareItemId(
                          e.target.value === "" ? "" : Number(e.target.value) || "",
                        )
                      }
                    />
                  </label>
                  {typeof compareItemId === "number" && (
                    <div className="rounded-lg border border-border/50 p-3 text-xs">
                      <p>
                        Current id <strong>{selectedSlot.id}</strong> vs target{" "}
                        <strong>{compareItemId}</strong>
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {selectedSlot.id === compareItemId
                          ? "Same item id."
                          : "Different item ids. Full stat deltas require ForeverDB or Blizzard static item payloads — not fabricated here."}
                      </p>
                      <WowheadItemLink itemId={compareItemId} name="Target on Wowhead" />
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Select an equipped item.</p>
              )}

              <div className="mt-6">
                <h3 className="text-sm font-semibold text-gold">Equipment history</h3>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {(heroCtxQuery.data && "equipmentHistory" in heroCtxQuery.data
                    ? heroCtxQuery.data.equipmentHistory
                    : []
                  ).map((snap) => (
                    <li key={snap.id}>
                      {new Date(snap.captured_at).toLocaleString()} · ilvl{" "}
                      {snap.item_level ?? "—"}
                    </li>
                  ))}
                  {!(
                    heroCtxQuery.data &&
                    "equipmentHistory" in heroCtxQuery.data &&
                    heroCtxQuery.data.equipmentHistory.length
                  ) && <li>History starts when Intelligence captures valid snapshots.</li>}
                </ul>
              </div>
            </div>
          </section>
        )}

        {tab === "builds" && (
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="panel-ascended rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-gold" />
                <h2 className="font-semibold text-gold">Talent builds</h2>
              </div>
              <ul className="mt-3 space-y-2">
                {(buildsQuery.data?.builds ?? []).map((b: TalentBuildDto) => (
                  <li
                    key={b.id}
                    className="rounded-xl border border-border/50 px-3 py-3 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">{b.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.classSlug} · {b.pointsSpent} pts · {b.activity}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="pressable rounded-md border border-border/60 px-2 py-1 text-[11px]"
                          onClick={() => {
                            setManualClass(b.classSlug as ForeverClassSlug);
                            setAllocation(b.allocation);
                            setBuildName(b.name);
                            setTab("talents");
                          }}
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          className="pressable rounded-md border border-border/60 px-2 py-1 text-[11px]"
                          onClick={() =>
                            void (async () => {
                              const res = await runShareTalent({
                                data: { id: b.id, enabled: !b.shareEnabled },
                              });
                              if (res.ok && res.build.shareToken) {
                                setMessage(
                                  res.build.shareEnabled
                                    ? `Share token: ${res.build.shareToken}`
                                    : "Sharing disabled.",
                                );
                              }
                              await queryClient.invalidateQueries({
                                queryKey: ["intel-talent-builds"],
                              });
                            })()
                          }
                        >
                          {b.shareEnabled ? "Unshare" : "Share"}
                        </button>
                        <button
                          type="button"
                          className="pressable rounded-md border border-border/60 px-2 py-1 text-[11px] text-destructive"
                          onClick={() =>
                            void (async () => {
                              await runDeleteTalent({ data: { id: b.id } });
                              await queryClient.invalidateQueries({
                                queryKey: ["intel-talent-builds"],
                              });
                            })()
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    {b.shareEnabled && b.shareToken && (
                      <p className="mt-2 break-all text-[11px] text-muted-foreground">
                        Token {b.shareToken}
                      </p>
                    )}
                  </li>
                ))}
                {!buildsQuery.data?.builds?.length && (
                  <li className="text-sm text-muted-foreground">No saved talent builds yet.</li>
                )}
              </ul>
            </div>

            <div className="panel-ascended rounded-2xl p-4">
              <h2 className="font-semibold text-gold">Target gear sets</h2>
              <ul className="mt-3 space-y-2">
                {(gearSetsQuery.data?.sets ?? []).map((s) => {
                  const slots = Object.keys(s.slots);
                  const obtained = slots.filter((k) => s.slots[k]?.obtained).length;
                  return (
                    <li key={s.id} className="rounded-xl border border-border/50 px-3 py-3 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-foreground">{s.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {obtained}/{slots.length} marked obtained · {s.activity}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="pressable rounded-md border border-border/60 px-2 py-1 text-[11px] text-destructive"
                          onClick={() =>
                            void (async () => {
                              await runDeleteGear({ data: { id: s.id } });
                              await queryClient.invalidateQueries({
                                queryKey: ["intel-gear-sets"],
                              });
                            })()
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
                {!gearSetsQuery.data?.sets?.length && (
                  <li className="text-sm text-muted-foreground">
                    No personal target sets yet. Capture one from Gear.
                  </li>
                )}
              </ul>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
