import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  ChevronDown,
  Copy,
  Database,
  Info,
  Loader2,
  Swords,
  Trash2,
} from "lucide-react";

import { BiSPanel } from "@/components/eclipse/BiSPanel";
import { ClassIntel } from "@/components/eclipse/ClassIntel";
import { ClassSpellbook } from "@/components/eclipse/ClassSpellbook";
import { DungeonIntel } from "@/components/eclipse/DungeonIntel";
import { GearGapAnalysis } from "@/components/eclipse/GearGapAnalysis";
import { ItemExplorer } from "@/components/eclipse/ItemExplorer";
import { ItemSetsPanel } from "@/components/eclipse/ItemSetsPanel";
import { PanelErrorBoundary } from "@/components/eclipse/PanelErrorBoundary";
import { WishlistPanel } from "@/components/eclipse/WishlistPanel";
import { z } from "zod";

import { ProgressRing } from "@/components/eclipse/ProgressRing";
import { ProviderBadge } from "@/components/eclipse/ProviderBadge";
import { ShareBuildCard } from "@/components/eclipse/ShareBuildCard";
import { SlotHeatmap } from "@/components/eclipse/SlotHeatmap";
import { TabPulse } from "@/components/eclipse/TabPulse";
import { TipTone } from "@/components/eclipse/TipTone";
import { AppTabs } from "@/components/journey/AppTabs";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import { TalentCalculator } from "@/components/intelligence/TalentCalculator";
import { WowheadItemLink } from "@/components/intelligence/WowheadItemLink";
import {
  ACTIVITY_LABEL,
  CLASS_LABEL,
  CORE_SLOTS,
  SLOT_GROUPS,
  SLOT_SHORT,
  classIconUrl,
  formatRelative,
  parseStatLines,
  qualityColor,
} from "@/components/intelligence/intel-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  deleteGearSet,
  deleteTalentBuild,
  getHeroIntelligenceContext,
  getIntelProviders,
  getSharedTalentBuild,
  getTalentClassData,
  listMyGearSets,
  listMyTalentBuilds,
  saveGearSet,
  saveTalentBuild,
  setTalentBuildShare,
  type GearSetDto,
  type TalentBuildDto,
} from "@/lib/intelligence.functions";
import {
  mapLiveToAllocation,
  treeDistributionFromKeys,
} from "@/lib/intelligence/live-talents";
import type {
  ForeverClassSlug,
  LiveSpecializationSnapshot,
  ProviderCapabilityReport,
  TalentAllocation,
} from "@/lib/intelligence/types";
import {
  FOREVER_CLASS_SLUGS,
  classNameToSlug,
  talentPointsForLevel,
} from "@/lib/intelligence/types";
import { totalPointsSpent } from "@/lib/intelligence/talent-rules";
import { classLightKey } from "@/lib/ascension";
import { buildAdvisorTips, countCoreEquipped } from "@/lib/eclipse-advisor";
import { copyText, downloadTextFile } from "@/lib/eclipse-clipboard";
import { FOREVER_DUNGEON_STUBS } from "@/data/forever-dungeons-stub";
import { ECLIPSE_EMPTY } from "@/lib/eclipse-copy";
import { formatTalentBuildExport } from "@/lib/eclipse-export-build";
import { formatGearSetExport } from "@/lib/eclipse-export-gear";
import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";
import { ensureWowheadPower } from "@/lib/intelligence/wowhead";
import { getSocialSnapshot } from "@/lib/social.functions";
import { cn } from "@/lib/utils";
import type { EquippedItem, SlotType } from "@/lib/wow-types";

const searchSchema = z.object({
  tab: z
    .enum(["overview", "talents", "gear", "builds", "progression", "advisor", "foreverdb"])
    .catch("overview"),
  hero: z.string().uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/app/intelligence")({
  beforeLoad: () => guardJourney(["app"]),
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Intelligence — Forever Armory Eclipse" }] }),
  component: IntelligencePage,
});

type IntelTab = z.infer<typeof searchSchema>["tab"];

const TABS: { id: IntelTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "talents", label: "Talents" },
  { id: "gear", label: "Gear" },
  { id: "builds", label: "Builds" },
  { id: "progression", label: "Progress" },
  { id: "foreverdb", label: "ForeverDB" },
  { id: "advisor", label: "Advisor" },
];

function liveTalentSummary(live: LiveSpecializationSnapshot | null | undefined): {
  label: string;
  points: number | null;
  canLoad: boolean;
} {
  if (!live) return { label: "Talent data not loaded yet", points: null, canLoad: false };
  if (live.state === "unavailable") {
    return { label: live.rawNote ?? "Live talents unavailable", points: null, canLoad: false };
  }
  if (live.state === "empty") {
    return { label: "No talents allocated (verified empty)", points: 0, canLoad: false };
  }
  const points = live.trees.reduce((s, t) => s + t.spentPoints, 0);
  const dist = live.trees.map((t) => t.spentPoints).join("/");
  const spec = live.activeSpecName ? ` · ${live.activeSpecName}` : "";
  return {
    label: `${points} points (${dist})${spec}`,
    points,
    canLoad: live.talents.length > 0,
  };
}

function IntelligencePage() {
  const { journey } = Route.useRouteContext();
  const { tab, hero: heroParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    setFocusMode(loadEclipseSettings().focusMode);
  }, []);

  const listHeroes = useServerFn(listMyHeroes);
  const loadSocial = useServerFn(getSocialSnapshot);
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
  const runImportShared = useServerFn(getSharedTalentBuild);

  const rosterQuery = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => listHeroes(),
  });
  const socialQuery = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 1000 * 15,
  });
  const roster = rosterQuery.data ?? [];
  const selectedHero =
    roster.find((h) => h.id === heroParam) ?? roster.find((h) => h.isPrimary) ?? roster[0] ?? null;
  const socialBadge =
    (socialQuery.data?.requests.filter((r) => r.direction === "incoming").length ?? 0) +
    (socialQuery.data?.incomingInvites.length ?? 0);

  const [manualClass, setManualClass] = useState<ForeverClassSlug | null>(null);
  const [allocation, setAllocation] = useState<TalentAllocation>({});
  const [buildName, setBuildName] = useState("My build");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [compareItemId, setCompareItemId] = useState<number | "">("");
  const [selectedSlot, setSelectedSlot] = useState<EquippedItem | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [importToken, setImportToken] = useState("");

  useEffect(() => {
    if (!selectedHero) return;
    if (heroParam === selectedHero.id) return;
    void navigate({ search: (prev) => ({ ...prev, hero: selectedHero.id }), replace: true });
  }, [selectedHero, heroParam, navigate]);

  const providersQuery = useQuery({
    queryKey: ["intel-providers"],
    queryFn: () => loadProviders(),
    enabled: sourcesOpen,
    staleTime: 60_000,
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

  const effectiveClass = manualClass ?? classSlug;

  const talentDataQuery = useQuery({
    queryKey: ["intel-talent-data", effectiveClass],
    queryFn: () => loadTalentData({ data: { classSlug: effectiveClass } }),
  });

  const buildsQuery = useQuery({
    queryKey: ["intel-talent-builds"],
    queryFn: () => loadTalentBuilds(),
  });
  const gearSetsQuery = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => loadGearSets(),
  });

  useEffect(() => {
    if (tab === "gear" || tab === "talents") ensureWowheadPower();
  }, [tab]);

  const character =
    heroCtxQuery.data && "character" in heroCtxQuery.data ? heroCtxQuery.data.character : null;
  const equipped = character?.items ?? [];
  const liveTalents =
    heroCtxQuery.data && "liveTalents" in heroCtxQuery.data ? heroCtxQuery.data.liveTalents : null;
  const equipmentHistory =
    heroCtxQuery.data && "equipmentHistory" in heroCtxQuery.data
      ? heroCtxQuery.data.equipmentHistory
      : [];
  const providers: ProviderCapabilityReport[] =
    providersQuery.data?.providers ??
    (heroCtxQuery.data && "providers" in heroCtxQuery.data && Array.isArray(heroCtxQuery.data.providers)
      ? heroCtxQuery.data.providers
      : []);

  const liveSummary = liveTalentSummary(liveTalents);
  const mappedLive = useMemo(() => {
    if (!talentDataQuery.data || !liveTalents || liveTalents.state !== "loaded") return null;
    return mapLiveToAllocation(talentDataQuery.data, liveTalents);
  }, [talentDataQuery.data, liveTalents]);

  const points = useMemo(
    () => ({
      spent: totalPointsSpent(allocation),
      available: talentPointsForLevel(level),
    }),
    [allocation, level],
  );

  const equippedBySlot = useMemo(() => {
    const map = new Map<SlotType, EquippedItem>();
    for (const item of equipped) map.set(item.slot, item);
    return map;
  }, [equipped]);

  const gearFilled = CORE_SLOTS.filter((s) => equippedBySlot.has(s)).length;

  const classKey = classLightKey(
    character?.className ?? selectedHero?.className ?? CLASS_LABEL[effectiveClass],
  );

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

  function loadLiveIntoCalculator() {
    if (!mappedLive || mappedLive.matched === 0) {
      setMessage("No matching live talent ranks to load.");
      return;
    }
    setAllocation(mappedLive.allocation);
    setManualClass(null);
    const unmatched =
      mappedLive.unmatched.length > 0
        ? ` (${mappedLive.unmatched.length} names unmatched)`
        : "";
    setMessage(`Loaded ${mappedLive.matched} live talent ranks into the calculator${unmatched}.`);
    setTab("talents");
  }

  const advisorTips = buildAdvisorTips({
    hasHero: Boolean(selectedHero),
    level,
    itemLevel: character?.itemLevel ?? selectedHero?.itemLevel ?? null,
    equippedCount: countCoreEquipped(equipped),
    liveTalentPoints: liveSummary.points,
    liveTalentState: liveTalents?.state ?? null,
    talentBuildCount: buildsQuery.data?.builds?.length ?? 0,
    gearSetCount: gearSetsQuery.data?.sets?.length ?? 0,
    socialAlerts: socialBadge,
  });

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden">
      <JourneyTopBar profile={journey.profile} />

      <div
        className={cn("intel-root eclipse-root min-h-0 flex-1", focusMode && "is-focus")}
        data-class={classKey}
      >
        <div className="intel-chrome">
          <div className="flex items-center justify-end px-2 pt-1">
            <button
              type="button"
              className="eclipse-chip pressable text-[11px]"
              aria-pressed={focusMode}
              onClick={() => {
                const next = !focusMode;
                setFocusMode(next);
                saveEclipseSettings({ focusMode: next });
              }}
            >
              {focusMode ? "Exit focus" : "Focus mode"}
            </button>
          </div>
          <HeroContextBar
            hero={selectedHero}
            roster={roster}
            characterAvatar={character?.avatarUrl ?? selectedHero?.avatarUrl}
            level={level}
            classSlug={classSlug}
            liveLabel={liveSummary.label}
            onSelect={(id) =>
              void navigate({
                search: (prev) => ({ ...prev, hero: id || undefined }),
              })
            }
          />

          <nav className="intel-tabs" aria-label="Intelligence sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={cn("intel-tab pressable", tab === t.id && "is-active")}
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.id === "advisor" ? <TabPulse count={advisorTips.length} /> : null}
              </button>
            ))}
          </nav>

          {message && <p className="intel-toast">{message}</p>}
        </div>

        <div className="intel-scroll" key={tab}>
          {tab === "overview" && (
            <OverviewPanel
              hero={selectedHero}
              level={level}
              classSlug={classSlug}
              liveSummary={liveSummary}
              liveTalents={liveTalents}
              gearFilled={gearFilled}
              gearTotal={CORE_SLOTS.length}
              itemLevel={character?.itemLevel ?? selectedHero?.itemLevel ?? null}
              talentBuilds={buildsQuery.data?.builds?.length ?? 0}
              gearSets={gearSetsQuery.data?.sets?.length ?? 0}
              historyCount={equipmentHistory.length}
              calcPoints={points}
              onOpenTab={setTab}
              onLoadLive={loadLiveIntoCalculator}
              onOpenSources={() => setSourcesOpen(true)}
              loading={heroCtxQuery.isLoading}
              providers={providers}
            />
          )}

          {tab === "talents" && (
            <section className="intel-panel">
              <div className="intel-toolbar">
                <label className="intel-field">
                  Class
                  <select
                    value={effectiveClass}
                    onChange={(e) => {
                      setManualClass(e.target.value as ForeverClassSlug);
                      setAllocation({});
                    }}
                  >
                    {FOREVER_CLASS_SLUGS.map((c) => (
                      <option key={c} value={c}>
                        {CLASS_LABEL[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="intel-field grow">
                  Build name
                  <Input value={buildName} onChange={(e) => setBuildName(e.target.value)} />
                </label>
                <div className="intel-actions" style={{ marginTop: 0 }}>
                  <Button
                    type="button"
                    size="sm"
                    disabled={Boolean(busy)}
                    onClick={() => void saveCurrentTalentBuild(false)}
                  >
                    Save build
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={Boolean(busy)}
                    onClick={() => void saveCurrentTalentBuild(true)}
                  >
                    <Copy className="size-3.5" />
                    Duplicate
                  </Button>
                  {liveSummary.canLoad && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={loadLiveIntoCalculator}
                    >
                      Load live
                    </Button>
                  )}
                </div>
              </div>

              {talentDataQuery.isLoading && (
                <p className="intel-muted flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" /> Loading Forever talent trees…
                </p>
              )}
              {talentDataQuery.data && (
                <TalentCalculator
                  data={talentDataQuery.data}
                  level={level}
                  allocation={allocation}
                  onChange={setAllocation}
                  compare={mappedLive?.allocation ?? null}
                  compareLabel="Live hero"
                />
              )}
              {talentDataQuery.data?.provenance.attributionHtml && (
                <p
                  className="intel-muted mt-3 text-[11px]"
                  dangerouslySetInnerHTML={{
                    __html: talentDataQuery.data.provenance.attributionHtml,
                  }}
                />
              )}
            </section>
          )}

          {tab === "gear" && (
            <GearPanel
              equipped={equipped}
              equippedBySlot={equippedBySlot}
              selected={selectedSlot}
              onSelect={setSelectedSlot}
              compareItemId={compareItemId}
              onCompareId={setCompareItemId}
              history={equipmentHistory}
              loading={heroCtxQuery.isLoading}
              busy={Boolean(busy)}
              onCapture={() => void createTargetFromEquipped()}
            />
          )}

          {tab === "builds" && (
            <BuildsPanel
              talentBuilds={buildsQuery.data?.builds ?? []}
              gearSets={gearSetsQuery.data?.sets ?? []}
              importToken={importToken}
              onImportToken={setImportToken}
              onImportShared={() =>
                void (async () => {
                  const token = importToken.trim();
                  if (!token) {
                    setMessage("Paste a share token first.");
                    return;
                  }
                  setBusy("import-shared");
                  const res = await runImportShared({ data: { token } });
                  setBusy(null);
                  if (!res.ok) {
                    setMessage(res.message);
                    return;
                  }
                  setManualClass(res.build.classSlug as ForeverClassSlug);
                  setAllocation(res.build.allocation);
                  setBuildName(`${res.build.name} (imported)`);
                  setMessage("Shared build loaded into the calculator. Save to keep your copy.");
                  setTab("talents");
                })()
              }
              importBusy={busy === "import-shared"}
              onLoadTalent={(b) => {
                setManualClass(b.classSlug as ForeverClassSlug);
                setAllocation(b.allocation);
                setBuildName(b.name);
                setTab("talents");
              }}
              onShare={(b) =>
                void (async () => {
                  const res = await runShareTalent({
                    data: { id: b.id, enabled: !b.shareEnabled },
                  });
                  if (res.ok) {
                    setMessage(
                      res.build.shareEnabled && res.build.shareToken
                        ? `Share enabled · token ${res.build.shareToken}`
                        : "Sharing disabled.",
                    );
                  }
                  await queryClient.invalidateQueries({ queryKey: ["intel-talent-builds"] });
                })()
              }
              onDeleteTalent={(id) =>
                void (async () => {
                  await runDeleteTalent({ data: { id } });
                  await queryClient.invalidateQueries({ queryKey: ["intel-talent-builds"] });
                })()
              }
              onDeleteGear={(id) =>
                void (async () => {
                  await runDeleteGear({ data: { id } });
                  await queryClient.invalidateQueries({ queryKey: ["intel-gear-sets"] });
                })()
              }
              onDuplicateTalent={(b) =>
                void (async () => {
                  setBusy("dup-talent");
                  const res = await runSaveTalent({
                    data: {
                      name: `${b.name} copy`,
                      classSlug: b.classSlug as ForeverClassSlug,
                      levelCap: b.levelCap,
                      allocation: b.allocation,
                      activity: b.activity,
                      heroId: b.heroId,
                    },
                  });
                  setBusy(null);
                  setMessage(res.ok ? "Talent build duplicated." : res.message);
                  await queryClient.invalidateQueries({ queryKey: ["intel-talent-builds"] });
                })()
              }
              onDuplicateGear={(s) =>
                void (async () => {
                  setBusy("dup-gear");
                  const payload: Parameters<typeof runSaveGear>[0]["data"] = {
                    name: `${s.name} copy`,
                    activity: s.activity,
                    slots: s.slots,
                    heroId: s.heroId,
                  };
                  if (s.description) payload.description = s.description;
                  const res = await runSaveGear({ data: payload });
                  setBusy(null);
                  setMessage(res.ok ? "Gear set duplicated." : res.message);
                  await queryClient.invalidateQueries({ queryKey: ["intel-gear-sets"] });
                })()
              }
            />
          )}

          {tab === "progression" && (
            <section className="space-y-3">
              <div className="intel-panel">
                <p className="intel-kicker">Progression</p>
                <h2 className="intel-title text-base">Verified checklist</h2>
                <p className="intel-muted mt-2">
                  Built only from your hero, live talents, equipment, and saved plans — never invented BiS.
                </p>
                <div className="mt-4 flex flex-wrap gap-4">
                  <ProgressRing
                    value={gearFilled / Math.max(1, CORE_SLOTS.length)}
                    label="Core slots filled"
                  />
                  <ProgressRing
                    value={
                      liveSummary.points != null
                        ? liveSummary.points / Math.max(1, talentPointsForLevel(level))
                        : 0
                    }
                    label="Live talent spend"
                  />
                </div>
                <ul className="mt-4 space-y-2 text-sm">
                  <li className="eclipse-list-item">
                    <span>Talent points</span>
                    <span className="ml-auto font-semibold">
                      {liveSummary.points != null
                        ? `${liveSummary.points}/${talentPointsForLevel(level)}`
                        : liveSummary.label}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Core gear slots</span>
                    <span className="ml-auto font-semibold">
                      {gearFilled}/{CORE_SLOTS.length}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Item level</span>
                    <span className="ml-auto font-semibold">
                      {character?.itemLevel ?? selectedHero?.itemLevel ?? "—"}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Saved talent builds</span>
                    <span className="ml-auto font-semibold">
                      {buildsQuery.data?.builds?.length ?? 0}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Personal gear targets</span>
                    <span className="ml-auto font-semibold">
                      {gearSetsQuery.data?.sets?.length ?? 0}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Equipment snapshots</span>
                    <span className="ml-auto font-semibold">{equipmentHistory.length}</span>
                  </li>
                </ul>
                <div className="intel-actions">
                  <button type="button" className="intel-chip is-primary" onClick={() => setTab("talents")}>
                    Open talents
                  </button>
                  <button type="button" className="intel-chip" onClick={() => setTab("gear")}>
                    Open gear
                  </button>
                </div>
              </div>
              <div className="intel-panel">
                <p className="intel-kicker">Dungeons</p>
                <h2 className="intel-title text-base">Acquisition intel</h2>
                <p className="intel-muted mt-2">{ECLIPSE_EMPTY.foreverDb}</p>
                <ul className="mt-3 space-y-2">
                  {FOREVER_DUNGEON_STUBS.map((d) => (
                    <li key={d.id} className="eclipse-list-item flex-col items-start gap-1">
                      <span className="text-sm font-semibold text-foreground">{d.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {d.tier} · levels {d.levelHint}
                      </span>
                      <span className="text-xs text-muted-foreground">{d.notes}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {tab === "foreverdb" && (
            <ForeverDBTab
              className={character?.className ?? selectedHero?.className ?? CLASS_LABEL[effectiveClass]}
              spec={selectedHero?.spec ?? (liveTalents?.activeSpecName ?? null)}
              level={level}
              classSlug={effectiveClass}
              equipped={equipped}
            />
          )}

          {tab === "advisor" && (
            <section className="intel-panel">
              <p className="intel-kicker">Azeroth Advisor</p>
              <h2 className="intel-title text-base">Rule-based guidance</h2>
              <p className="intel-muted mt-2">
                Tips are generated from verified local signals only. No paid AI. No fabricated BiS.
              </p>
              <ul className="mt-4 space-y-2">
                {advisorTips.map((tip) => (
                  <li key={tip.id}>
                    <button
                      type="button"
                      className="eclipse-list-item pressable w-full text-left"
                      onClick={() => {
                        if (tip.href === "/app/intelligence") setTab("talents");
                        else if (tip.href === "/app/heroes")
                          void navigate({ to: "/app/heroes", viewTransition: true });
                        else if (tip.href === "/app/social")
                          void navigate({ to: "/app/social", viewTransition: true });
                        else if (tip.href === "/app/compare")
                          void navigate({ to: "/app/compare", viewTransition: true });
                      }}
                    >
                      <span className="flex min-w-0 flex-1 items-start gap-2">
                        <TipTone tone={tip.tone} className="mt-1.5" />
                        <span className="min-w-0 flex-1">
                          <strong className="block text-sm text-foreground">{tip.title}</strong>
                          <span className="block text-xs text-muted-foreground">{tip.detail}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <AppTabs active="intelligence" socialBadge={socialBadge} />

      <Dialog open={sourcesOpen} onOpenChange={setSourcesOpen}>
        <DialogContent variant="sheet">
          <DialogHeader>
            <DialogTitle>Data sources</DialogTitle>
            <DialogDescription>
              Intelligence combines verified Forever game data. Unavailable providers never invent
              recommendations.
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm">
            {providersQuery.isLoading && providers.length === 0 && (
              <li className="text-muted-foreground">Loading sources…</li>
            )}
            {providers.map((p) => (
              <li
                key={p.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-border/40 px-3 py-2"
              >
                <span>
                  <span className="font-medium text-foreground">{p.label}</span>
                  {p.detail ? (
                    <span className="mt-0.5 block text-xs text-muted-foreground">{p.detail}</span>
                  ) : null}
                </span>
                <span className="shrink-0 text-xs font-semibold uppercase text-muted-foreground">
                  {p.status}
                </span>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HeroContextBar({
  hero,
  roster,
  characterAvatar,
  level,
  classSlug,
  liveLabel,
  onSelect,
}: {
  hero: Hero | null;
  roster: Hero[];
  characterAvatar: string | null | undefined;
  level: number;
  classSlug: ForeverClassSlug;
  liveLabel: string;
  onSelect: (id: string) => void;
}) {
  const name = hero ? `${hero.firstName} ${hero.lastName}` : "No hero selected";
  const initials = hero
    ? `${hero.firstName.slice(0, 1)}${hero.lastName.slice(0, 1)}`.toUpperCase()
    : "?";

  return (
    <div className="intel-hero">
      <div className="intel-hero-portrait" aria-hidden>
        {characterAvatar ? (
          <img src={characterAvatar} alt="" />
        ) : (
          <span className="intel-hero-portrait-fallback">
            {hero ? (
              <img src={classIconUrl(classSlug)} alt="" width={28} height={28} />
            ) : (
              initials
            )}
          </span>
        )}
      </div>
      <div className="intel-hero-meta">
        <p className="intel-hero-name">{name}</p>
        <p className="intel-hero-sub">
          {hero
            ? `Level ${level} · ${hero.className ?? CLASS_LABEL[classSlug]}${hero.spec ? ` · ${hero.spec}` : ""}`
            : "Save a Forever hero to contextualize Intelligence"}
          {hero ? ` · ${liveLabel}` : null}
        </p>
      </div>
      {roster.length > 0 ? (
        <label className="sr-only" htmlFor="intel-hero-select">
          Select hero
        </label>
      ) : (
        <Link
          to="/onboarding/hero"
          className="pressable rounded-lg bg-gold px-3 py-2 text-xs font-bold text-primary-foreground"
        >
          Add hero
        </Link>
      )}
      {roster.length > 0 && (
        <div className="relative shrink-0">
          <select
            id="intel-hero-select"
            className="intel-hero-select"
            value={hero?.id ?? ""}
            onChange={(e) => onSelect(e.target.value)}
            aria-label="Select hero"
          >
            {roster.map((h) => (
              <option key={h.id} value={h.id}>
                {h.firstName} {h.lastName}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground opacity-0"
            aria-hidden
          />
        </div>
      )}
    </div>
  );
}

function OverviewPanel({
  hero,
  level,
  classSlug,
  liveSummary,
  liveTalents,
  gearFilled,
  gearTotal,
  itemLevel,
  talentBuilds,
  gearSets,
  historyCount,
  calcPoints,
  onOpenTab,
  onLoadLive,
  onOpenSources,
  loading,
  providers,
}: {
  hero: Hero | null;
  level: number;
  classSlug: ForeverClassSlug;
  liveSummary: { label: string; points: number | null; canLoad: boolean };
  liveTalents: LiveSpecializationSnapshot | null;
  gearFilled: number;
  gearTotal: number;
  itemLevel: number | null;
  talentBuilds: number;
  gearSets: number;
  historyCount: number;
  calcPoints: { spent: number; available: number };
  onOpenTab: (tab: IntelTab) => void;
  onLoadLive: () => void;
  onOpenSources: () => void;
  loading: boolean;
  providers: ProviderCapabilityReport[];
}) {
  const dist =
    liveTalents?.state === "loaded"
      ? liveTalents.trees.map((t) => t.spentPoints).join(" / ")
      : null;

  return (
    <div className="space-y-3">
      <section className="intel-panel">
        <div className="flex items-start gap-3">
          <img
            src={classIconUrl(classSlug)}
            alt=""
            width={40}
            height={40}
            className="rounded-md border border-border/50"
          />
          <div className="min-w-0 flex-1">
            <p className="intel-kicker">Command</p>
            <h2 className="intel-title">
              {hero ? `${hero.firstName}'s path` : "Choose a hero"}
            </h2>
            <p className="intel-muted mt-1">
              {loading
                ? "Refreshing Forever armory data…"
                : hero
                  ? `Level ${level} ${CLASS_LABEL[classSlug]} — plan talents, track gear, and keep personal builds.`
                  : "Intelligence uses your saved Forever heroes. Nothing here invents BiS or fake scores."}
            </p>
          </div>
          <button type="button" className="intel-sources-btn" onClick={onOpenSources}>
            <Info className="mr-1 inline size-3" aria-hidden />
            Sources
          </button>
        </div>

        {providers.length > 0 && (
          <div className="eclipse-chip-row mt-3">
            {providers.slice(0, 4).map((p) => (
              <ProviderBadge key={p.id} label={p.label} status={p.status} />
            ))}
          </div>
        )}

        <div className="intel-stat-row mt-4">
          <div className="intel-stat">
            <strong>
              {liveSummary.points != null ? liveSummary.points : "—"}
            </strong>
            <span>Live talent pts</span>
          </div>
          <div className="intel-stat">
            <strong>
              {gearFilled}/{gearTotal}
            </strong>
            <span>Core slots</span>
          </div>
          <div className="intel-stat">
            <strong>{itemLevel ?? "—"}</strong>
            <span>Item level</span>
          </div>
          <div className="intel-stat">
            <strong>{talentBuilds + gearSets}</strong>
            <span>Saved plans</span>
          </div>
        </div>

        <div className="intel-actions">
          <button type="button" className="intel-chip is-primary" onClick={() => onOpenTab("talents")}>
            Talent calculator
          </button>
          <button type="button" className="intel-chip" onClick={() => onOpenTab("gear")}>
            Gear intel
          </button>
          <button type="button" className="intel-chip" onClick={() => onOpenTab("builds")}>
            Build library
          </button>
          <button type="button" className="intel-chip" onClick={() => onOpenTab("foreverdb")}>
            <Database className="size-3 mr-1" aria-hidden />
            ForeverDB
          </button>
          {liveSummary.canLoad && (
            <button type="button" className="intel-chip" onClick={onLoadLive}>
              Load live talents
            </button>
          )}
        </div>
      </section>

      <div className="intel-grid-2">
        <section className="intel-panel">
          <p className="intel-kicker">Talents</p>
          <h3 className="intel-title text-base">Allocation</h3>
          <p className="intel-muted mt-2">{liveSummary.label}</p>
          {dist && <p className="mt-1 text-sm text-foreground">Trees {dist}</p>}
          <p className="intel-muted mt-2">
            Calculator draft: {calcPoints.spent}/{calcPoints.available} points
          </p>
        </section>

        <section className="intel-panel">
          <p className="intel-kicker">Progress</p>
          <h3 className="intel-title text-base">Your library</h3>
          <ul className="mt-2 space-y-1 text-sm text-foreground/90">
            <li>{talentBuilds} talent build{talentBuilds === 1 ? "" : "s"}</li>
            <li>{gearSets} personal target set{gearSets === 1 ? "" : "s"}</li>
            <li>
              {historyCount > 0
                ? `${historyCount} equipment snapshot${historyCount === 1 ? "" : "s"} captured`
                : "Equipment history starts after the first valid snapshot"}
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

function GearPanel({
  equipped,
  equippedBySlot,
  selected,
  onSelect,
  compareItemId,
  onCompareId,
  history,
  loading,
  busy,
  onCapture,
}: {
  equipped: EquippedItem[];
  equippedBySlot: Map<SlotType, EquippedItem>;
  selected: EquippedItem | null;
  onSelect: (item: EquippedItem | null) => void;
  compareItemId: number | "";
  onCompareId: (v: number | "") => void;
  history: { id: string; capturedAt: string; itemLevel: number | null }[];
  loading: boolean;
  busy: boolean;
  onCapture: () => void;
}) {
  const compareStats =
    selected && typeof compareItemId === "number"
      ? null // factual compare is id/ilvl only unless both items are known locally
      : null;
  void compareStats;

  const selectedStats = selected ? parseStatLines(selected.stats) : null;

  return (
    <div className="intel-grid-2">
      <section className="intel-panel">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="intel-kicker">Equipment</p>
            <h2 className="intel-title text-base">Equipped</h2>
          </div>
          <Swords className="size-4 text-gold" aria-hidden />
        </div>

        {loading && (
          <p className="intel-muted mt-3 flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Refreshing equipment…
          </p>
        )}

        {!loading && !equipped.length && (
          <p className="intel-muted mt-3">No equipment loaded for this hero.</p>
        )}

        {equipped.length > 0 && (
          <div className="mt-3">
            <SlotHeatmap
              bySlot={equippedBySlot}
              selectedSlot={selected?.slot ?? null}
              onSelect={(item) => onSelect(item)}
            />
          </div>
        )}

        <div className="mt-3 space-y-3">
          {SLOT_GROUPS.map((group) => (
            <div key={group.id}>
              <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                {group.label}
              </p>
              <ul className="intel-gear-list">
                {group.slots.map((slot) => {
                  const item = equippedBySlot.get(slot);
                  return (
                    <li key={slot}>
                      <button
                        type="button"
                        className={cn(
                          "intel-gear-item pressable",
                          selected?.slot === slot && "is-selected",
                        )}
                        onClick={() => onSelect(item ?? null)}
                        disabled={!item}
                      >
                        <span
                          className="intel-gear-icon"
                          style={
                            item
                              ? ({ "--quality": qualityColor(item.quality) } as CSSProperties)
                              : undefined
                          }
                        >
                          {item?.iconUrl ? (
                            <img src={item.iconUrl} alt="" width={36} height={36} />
                          ) : (
                            <span className="intel-gear-empty" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {item?.name ?? "Empty"}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {SLOT_SHORT[slot] ?? slot}
                            {item?.itemLevel != null ? ` · ilvl ${item.itemLevel}` : ""}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <Button
          type="button"
          className="mt-4"
          variant="secondary"
          disabled={busy || !equipped.length}
          onClick={onCapture}
        >
          Save as personal target set
        </Button>
        <p className="intel-muted mt-2 text-[11px]">
          Personal targets are not BiS claims. ForeverDB BiS activates when configured.
        </p>
      </section>

      <section className="intel-panel">
        <p className="intel-kicker">Inspect</p>
        <h2 className="intel-title text-base">Item detail</h2>

        {selected ? (
          <div className="mt-3 space-y-3">
            <div className="flex items-start gap-3">
              <span
                className="intel-gear-icon"
                style={{ "--quality": qualityColor(selected.quality) } as CSSProperties}
              >
                {selected.iconUrl ? (
                  <img src={selected.iconUrl} alt="" width={40} height={40} />
                ) : (
                  <span className="intel-gear-empty" />
                )}
              </span>
              <div>
                <p className="font-display text-lg text-foreground">{selected.name}</p>
                <p className="intel-muted">
                  {selected.slotName}
                  {selected.itemLevel != null ? ` · Item Level ${selected.itemLevel}` : ""}
                </p>
              </div>
            </div>
            <ul className="space-y-1 text-sm text-foreground/90">
              {selected.stats.slice(0, 14).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <WowheadItemLink itemId={selected.id} name="Wowhead Forever" />

            <label className="intel-field">
              Compare item id
              <Input
                inputMode="numeric"
                value={compareItemId}
                onChange={(e) =>
                  onCompareId(e.target.value === "" ? "" : Number(e.target.value) || "")
                }
              />
            </label>
            {typeof compareItemId === "number" && (
              <div className="rounded-lg border border-border/50 p-3 text-xs">
                <p>
                  Current <strong>{selected.id}</strong>
                  {selected.itemLevel != null ? ` · ilvl ${selected.itemLevel}` : ""} vs target{" "}
                  <strong>{compareItemId}</strong>
                </p>
                <p className="mt-1 text-muted-foreground">
                  {selected.id === compareItemId
                    ? "Same item id."
                    : "Different ids. Full target stats require ForeverDB or a known inventory item — not invented here."}
                </p>
                {selectedStats && selectedStats.size > 0 && (
                  <p className="mt-1 text-muted-foreground">
                    Equipped factual stats parsed: {selectedStats.size} lines.
                  </p>
                )}
                <WowheadItemLink itemId={compareItemId} name="Target on Wowhead" />
              </div>
            )}
          </div>
        ) : (
          <p className="intel-muted mt-3">Select an equipped item.</p>
        )}

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-gold">Equipment history</h3>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {history.map((snap) => (
              <li key={snap.id}>
                {formatRelative(snap.capturedAt)} · ilvl {snap.itemLevel ?? "—"}
              </li>
            ))}
            {!history.length && (
              <li>History begins when Intelligence captures a valid equipment snapshot.</li>
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}

function BuildsPanel({
  talentBuilds,
  gearSets,
  importToken,
  onImportToken,
  onImportShared,
  importBusy,
  onLoadTalent,
  onShare,
  onDeleteTalent,
  onDeleteGear,
  onDuplicateTalent,
  onDuplicateGear,
}: {
  talentBuilds: TalentBuildDto[];
  gearSets: GearSetDto[];
  importToken: string;
  onImportToken: (v: string) => void;
  onImportShared: () => void;
  importBusy: boolean;
  onLoadTalent: (b: TalentBuildDto) => void;
  onShare: (b: TalentBuildDto) => void;
  onDeleteTalent: (id: string) => void;
  onDeleteGear: (id: string) => void;
  onDuplicateTalent: (b: TalentBuildDto) => void;
  onDuplicateGear: (s: GearSetDto) => void;
}) {
  const [libraryFilter, setLibraryFilter] = useState("");
  const q = libraryFilter.trim().toLowerCase();
  const filteredTalents = q
    ? talentBuilds.filter((b) => `${b.name} ${b.classSlug} ${b.activity}`.toLowerCase().includes(q))
    : talentBuilds;
  const filteredGear = q
    ? gearSets.filter((s) => `${s.name} ${s.activity}`.toLowerCase().includes(q))
    : gearSets;

  return (
    <div className="space-y-3">
      <section className="intel-panel">
        <p className="intel-kicker">Library filter</p>
        <Input
          value={libraryFilter}
          onChange={(e) => setLibraryFilter(e.target.value)}
          placeholder="Filter builds and gear sets…"
          aria-label="Filter library"
          className="mt-2"
        />
      </section>
      <section className="intel-panel">
        <p className="intel-kicker">Import</p>
        <h2 className="intel-title text-base">Shared build token</h2>
        <p className="intel-muted mt-1">
          Paste a token from another player. Private notes and hero links are never included.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            value={importToken}
            onChange={(e) => onImportToken(e.target.value)}
            placeholder="Share token"
            className="min-w-[12rem] flex-1"
          />
          <Button type="button" size="sm" disabled={importBusy} onClick={onImportShared}>
            {importBusy ? <Loader2 className="size-3.5 animate-spin" /> : null}
            Import
          </Button>
        </div>
      </section>

      <div className="intel-grid-2">
      <section className="intel-panel">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-gold" aria-hidden />
          <div>
            <p className="intel-kicker">Library</p>
            <h2 className="intel-title text-base">Talent builds</h2>
          </div>
        </div>
        <ul className="mt-3 space-y-2">
          {filteredTalents.map((b) => {
            const dist = treeDistributionFromBuild(b);
            return (
              <li key={b.id} className="intel-build-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {CLASS_LABEL[b.classSlug as ForeverClassSlug] ?? b.classSlug} ·{" "}
                      {b.pointsSpent} pts
                      {dist ? ` (${dist})` : ""} · {ACTIVITY_LABEL[b.activity] ?? b.activity}
                    </p>
                  </div>
                  <div className="intel-build-actions">
                    <button type="button" className="intel-mini-btn" onClick={() => onLoadTalent(b)}>
                      Load
                    </button>
                    <button type="button" className="intel-mini-btn" onClick={() => onDuplicateTalent(b)}>
                      Duplicate
                    </button>
                    <button type="button" className="intel-mini-btn" onClick={() => onShare(b)}>
                      {b.shareEnabled ? "Unshare" : "Share"}
                    </button>
                    <button
                      type="button"
                      className="intel-mini-btn"
                      onClick={() => {
                        const text = formatTalentBuildExport({
                          name: b.name,
                          classSlug: b.classSlug,
                          level: b.levelCap,
                          allocation: b.allocation,
                          note: b.notes,
                        });
                        void copyText(text).then((ok) => {
                          if (!ok) {
                            downloadTextFile(
                              `${b.name.replace(/\s+/g, "-").toLowerCase()}-talents.txt`,
                              text,
                            );
                          }
                        });
                      }}
                    >
                      Export
                    </button>
                    <button
                      type="button"
                      className="intel-mini-btn is-danger"
                      onClick={() => onDeleteTalent(b.id)}
                      aria-label={`Delete ${b.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
                {b.shareEnabled && b.shareToken && (
                  <div className="mt-2">
                    <ShareBuildCard
                      name={b.name}
                      classSlug={b.classSlug}
                      pointsSpent={b.pointsSpent}
                      distribution={dist}
                      shareToken={b.shareToken}
                    />
                  </div>
                )}
              </li>
            );
          })}
          {!talentBuilds.length && (
            <li className="intel-muted">No saved talent builds yet. Craft one in Talents.</li>
          )}
          {talentBuilds.length > 0 && filteredTalents.length === 0 && (
            <li className="intel-muted">No talent builds match this filter.</li>
          )}
        </ul>
      </section>

      <section className="intel-panel">
        <p className="intel-kicker">Targets</p>
        <h2 className="intel-title text-base">Gear sets</h2>
        <ul className="mt-3 space-y-2">
          {filteredGear.map((s) => {
            const slots = Object.keys(s.slots);
            const obtained = slots.filter((k) => s.slots[k]?.obtained).length;
            return (
              <li key={s.id} className="intel-build-card space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {obtained}/{slots.length} obtained · {ACTIVITY_LABEL[s.activity] ?? s.activity}
                    </p>
                  </div>
                  <div className="intel-build-actions">
                    <button
                      type="button"
                      className="intel-mini-btn"
                      onClick={() => onDuplicateGear(s)}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="intel-mini-btn"
                      onClick={() => {
                        const text = formatGearSetExport(s);
                        void copyText(text).then((ok) => {
                          if (!ok) {
                            downloadTextFile(
                              `${s.name.replace(/\s+/g, "-").toLowerCase()}-gear.txt`,
                              text,
                            );
                          }
                        });
                      }}
                    >
                      Export
                    </button>
                    <button
                      type="button"
                      className="intel-mini-btn is-danger"
                      onClick={() => onDeleteGear(s.id)}
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
                <ProgressRing
                  value={slots.length ? obtained / slots.length : 0}
                  label="Target completion"
                />
              </li>
            );
          })}
          {!gearSets.length && (
            <li className="intel-muted">No personal target sets yet. Capture one from Gear.</li>
          )}
          {gearSets.length > 0 && filteredGear.length === 0 && (
            <li className="intel-muted">No gear sets match this filter.</li>
          )}
        </ul>
      </section>
      </div>
    </div>
  );
}

function treeDistributionFromBuild(b: TalentBuildDto): string | null {
  const fromKeys = treeDistributionFromKeys(b.allocation);
  if (fromKeys.every((n) => n === 0)) return null;
  return fromKeys.join("/");
}

const FDB_SECTIONS = [
  { id: "bis", label: "Best in Slot" },
  { id: "gaps", label: "Gear gaps" },
  { id: "items", label: "Item search" },
  { id: "sets", label: "Item sets" },
  { id: "dungeons", label: "Dungeons" },
  { id: "changes", label: "Class changes" },
  { id: "spellbook", label: "Spellbook" },
  { id: "wishlist", label: "Wishlist" },
] as const;

type FdbSectionId = (typeof FDB_SECTIONS)[number]["id"];

function ForeverDBTab({
  className,
  spec,
  level,
  classSlug: _classSlug,
  equipped,
}: {
  className: string;
  spec: string | null;
  level: number;
  classSlug: ForeverClassSlug;
  equipped: EquippedItem[];
}) {
  const [fdbSection, setFdbSection] = useState<FdbSectionId>("bis");
  const sectionLabel = FDB_SECTIONS.find((s) => s.id === fdbSection)?.label ?? "ForeverDB";

  return (
    <div className="space-y-3">
      <section className="intel-panel space-y-3">
        <div className="flex items-center gap-2">
          <Database className="size-4 shrink-0 text-gold" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="intel-kicker">ForeverDB</p>
            <h2 className="intel-title text-base">Live game data</h2>
          </div>
        </div>

        {/* Compact section switcher — one row on desktop, select on phone */}
        <label className="intel-field sm:hidden">
          Section
          <select
            value={fdbSection}
            onChange={(e) => setFdbSection(e.target.value as FdbSectionId)}
          >
            {FDB_SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <div className="hidden gap-1 overflow-x-auto pb-0.5 sm:flex" role="tablist" aria-label="ForeverDB sections">
          {FDB_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={fdbSection === s.id}
              onClick={() => setFdbSection(s.id)}
              className={cn(
                "shrink-0 rounded-full border border-border/50 px-3 py-1.5 text-[11px] font-medium transition-colors",
                fdbSection === s.id
                  ? "border-primary/50 bg-primary/12 text-primary"
                  : "text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <PanelErrorBoundary title={sectionLabel} key={fdbSection}>
        {fdbSection === "bis" && (
          <BiSPanel className={className} spec={spec} level={level} />
        )}
        {fdbSection === "gaps" && (
          <GearGapAnalysis
            className={className}
            spec={spec}
            level={level}
            equipped={equipped}
          />
        )}
        {fdbSection === "items" && (
          <section className="intel-panel">
            <p className="intel-kicker">Item Explorer</p>
            <h2 className="intel-title mb-3 text-base">Search Forever items</h2>
            <ItemExplorer />
          </section>
        )}
        {fdbSection === "sets" && <ItemSetsPanel equipped={equipped} />}
        {fdbSection === "dungeons" && <DungeonIntel />}
        {fdbSection === "changes" && (
          <section className="intel-panel">
            <p className="intel-kicker">Class Changes</p>
            <h2 className="intel-title mb-3 text-base">{className} patch history</h2>
            <ClassIntel className={className} limit={20} />
          </section>
        )}
        {fdbSection === "spellbook" && (
          <ClassSpellbook className={className} level={level} />
        )}
        {fdbSection === "wishlist" && <WishlistPanel />}
      </PanelErrorBoundary>
    </div>
  );
}
