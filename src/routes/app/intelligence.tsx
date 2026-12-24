import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  ArrowUpRight,
  Copy,
  Search,
  SlidersHorizontal,
  Library,
  Loader2,
  Swords,
  Trash2,
} from "lucide-react";

import { BiSPanel } from "@/components/eclipse/BiSPanel";
import { ClassIntel } from "@/components/eclipse/ClassIntel";
import { ClassSpellbook } from "@/components/eclipse/ClassSpellbook";
import { DungeonIntel } from "@/components/eclipse/DungeonIntel";
import { GearGapAnalysis } from "@/components/eclipse/GearGapAnalysis";
import { useCatalogItem } from "@/components/intelligence/use-catalog-item";
import { ItemExplorer } from "@/components/eclipse/ItemExplorer";
import { ItemSetsPanel } from "@/components/eclipse/ItemSetsPanel";
import { PanelErrorBoundary } from "@/components/eclipse/PanelErrorBoundary";
import { WishlistPanel } from "@/components/eclipse/WishlistPanel";
import { z } from "zod";

import { ProgressRing } from "@/components/eclipse/ProgressRing";
import { ShareBuildCard } from "@/components/eclipse/ShareBuildCard";
import { TipTone } from "@/components/eclipse/TipTone";
import { AppShell } from "@/components/eclipse/AppShell";
import { ArmoryMasthead } from "@/components/eclipse/ArmoryMasthead";
import "@/styles/intel-rebirth.css";
import { TalentCalculator } from "@/components/intelligence/TalentCalculator";
import { WowheadItemLink } from "@/components/intelligence/WowheadItemLink";
import {
  ACTIVITY_LABEL,
  CLASS_LABEL,
  CORE_SLOTS,
  SLOT_GROUPS,
  SLOT_SHORT,
  formatRelative,
  qualityColor,
} from "@/components/intelligence/intel-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteGearSet,
  deleteTalentBuild,
  getHeroIntelligenceContext,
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
  TalentAllocation,
} from "@/lib/intelligence/types";
import {
  FOREVER_CLASS_SLUGS,
  classNameToSlug,
  talentPointsForLevel,
} from "@/lib/intelligence/types";
import { buildAdvisorTips, countCoreEquipped } from "@/lib/eclipse-advisor";
import { copyText, downloadTextFile } from "@/lib/eclipse-clipboard";
import { formatTalentBuildExport } from "@/lib/eclipse-export-build";
import { formatGearSetExport } from "@/lib/eclipse-export-gear";
import { loadEclipseSettings, saveEclipseSettings } from "@/lib/eclipse-settings";
import { listMyHeroes } from "@/lib/heroes.functions";
import { guardJourney } from "@/lib/journey-guard";
import { ensureWowheadPower } from "@/lib/intelligence/wowhead";
import { getSocialSnapshot } from "@/lib/social.functions";
import { cn } from "@/lib/utils";
import type { EquippedItem, SlotType } from "@/lib/wow-types";

const toolIds = ["items", "dungeons", "sets", "spellbook", "changes", "bis", "gaps", "gear", "talents", "builds", "wishlist", "progression", "advisor"] as const;
const searchSchema = z.object({
  tab: z.enum([...toolIds, "overview", "foreverdb"]).catch("items"),
  hero: z.string().uuid().optional().catch(undefined),
  q: z.preprocess(
    (value) => typeof value === "number" && Number.isSafeInteger(value) ? String(value) : value,
    z.string().trim().max(100).optional(),
  ).catch(undefined),
});

export const Route = createFileRoute("/app/intelligence")({
  beforeLoad: () => guardJourney(["app"]),
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Intelligence — Forever Armory" }] }),
  component: IntelligencePage,
});

type IntelTab = (typeof toolIds)[number];
type Tool = { id: IntelTab; label: string };
const groups: { name: string; tools: Tool[] }[] = [
  { name: "Discover", tools: [
    { id: "items", label: "Item explorer" },
    { id: "dungeons", label: "Dungeons & raids" },
    { id: "sets", label: "Item sets" },
    { id: "spellbook", label: "Class spellbook" },
    { id: "changes", label: "Class changes" },
  ] },
  { name: "Optimize", tools: [
    { id: "bis", label: "Best in slot" },
    { id: "gaps", label: "Gear gaps" },
    { id: "gear", label: "Gear comparison" },
    { id: "talents", label: "Talent calculator" },
  ] },
  { name: "Plan", tools: [
    { id: "builds", label: "Build library" },
    { id: "wishlist", label: "Wishlist" },
    { id: "progression", label: "Progression" },
    { id: "advisor", label: "Advisor" },
  ] },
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
  const { tab: requestedTab, hero: heroParam, q } = Route.useSearch();
  const tab = requestedTab === "overview" ? "items" : requestedTab === "foreverdb" ? "bis" : requestedTab;
  const group = groups.find((entry) => entry.tools.some((tool) => tool.id === tab))!;
  const activeTool = group.tools.find((tool) => tool.id === tab)!;
  const needsEquipment = ["bis", "gaps", "gear", "talents", "sets", "progression", "advisor", "dungeons"].includes(tab);
  const usesClass = tab === "changes" || tab === "spellbook";
  const needsPlans = ["builds", "progression", "advisor"].includes(tab);
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    setFocusMode(loadEclipseSettings().focusMode);
  }, []);

  const listHeroes = useServerFn(listMyHeroes);
  const loadSocial = useServerFn(getSocialSnapshot);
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
  const [referenceClass, setReferenceClass] = useState<ForeverClassSlug | null>(null);
  const [importToken, setImportToken] = useState("");

  const heroCtxQuery = useQuery({
    queryKey: ["intel-hero-ctx", selectedHero?.id],
    enabled: needsEquipment && Boolean(selectedHero?.id),
    staleTime: 60_000,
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
    enabled: tab === "talents",
    staleTime: Infinity,
    queryFn: () => loadTalentData({ data: { classSlug: effectiveClass } }),
  });

  const buildsQuery = useQuery({
    queryKey: ["intel-talent-builds"],
    enabled: needsPlans,
    queryFn: () => loadTalentBuilds(),
  });
  const gearSetsQuery = useQuery({
    queryKey: ["intel-gear-sets"],
    enabled: needsPlans,
    queryFn: () => loadGearSets(),
  });

  useEffect(() => {
    if (tab === "gear" || tab === "talents") ensureWowheadPower();
  }, [tab]);

  const character =
    heroCtxQuery.data && "character" in heroCtxQuery.data ? heroCtxQuery.data.character : null;
  const equipped = useMemo(() => character?.items ?? [], [character]);
  const liveTalents =
    heroCtxQuery.data && "liveTalents" in heroCtxQuery.data ? heroCtxQuery.data.liveTalents : null;
  const equipmentHistory =
    heroCtxQuery.data && "equipmentHistory" in heroCtxQuery.data
      ? heroCtxQuery.data.equipmentHistory
      : [];
  const liveSummary = liveTalentSummary(liveTalents);
  const mappedLive = useMemo(() => {
    if (effectiveClass !== classSlug || !talentDataQuery.data || !liveTalents || liveTalents.state !== "loaded") return null;
    return mapLiveToAllocation(talentDataQuery.data, liveTalents);
  }, [talentDataQuery.data, liveTalents, effectiveClass, classSlug]);

  const equippedBySlot = useMemo(() => {
    const map = new Map<SlotType, EquippedItem>();
    for (const item of equipped) map.set(item.slot, item);
    return map;
  }, [equipped]);

  const gearFilled = CORE_SLOTS.filter((s) => equippedBySlot.has(s)).length;

  const spec = liveTalents?.activeSpecName ?? selectedHero?.spec ?? null;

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
    void navigate({ search: (prev) => ({ ...prev, tab: next, q: undefined }) });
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
    equippedCount: character ? countCoreEquipped(equipped) : null,
    liveTalentPoints: liveSummary.points,
    liveTalentState: liveTalents?.state ?? null,
    talentBuildCount: buildsQuery.data?.ok ? buildsQuery.data.builds.length : null,
    gearSetCount: gearSetsQuery.data?.ok ? gearSetsQuery.data.sets.length : null,
    socialAlerts: socialBadge,
  });

  return (
    <AppShell profile={journey.profile} active="intelligence" socialBadge={socialBadge} wide>
      <div className={cn("archive intel-root", focusMode && "archive-focus")}>
        <ArmoryMasthead title="Intelligence" icon={SlidersHorizontal} scene="archive" className="intelligence-heading">
          <div className="intelligence-controls">
            <label className="intelligence-select">
              <span className="sr-only">Choose a tool</span>
              <select value={tab} onChange={(event) => setTab(event.target.value as IntelTab)}>
                {groups.map(group => <optgroup key={group.name} label={group.name}>
                  {group.tools.map(tool => <option key={tool.id} value={tool.id}>{tool.label}</option>)}
                </optgroup>)}
              </select>
            </label>
            <button type="button" className="archive-focus-toggle" aria-pressed={focusMode}
              onClick={() => {setFocusMode(!focusMode); saveEclipseSettings({focusMode:!focusMode});}}>
              <SlidersHorizontal size={15} aria-hidden /><span>Focus</span>
            </button>
          </div>
        </ArmoryMasthead>
        <div className="archive-layout archive-workspace">
          <nav className="archive-tool-index" aria-label="Intelligence tools">
            {groups.map(({ name, tools }) => (
              <section key={name} aria-label={name}>
                <p>{name}</p>
                <ul>
                  {tools.map(({ id, label }) => (
                    <li key={id}>
                      <Link
                        to="/app/intelligence"
                        search={(previous) => ({
                          ...previous,
                          tab: id,
                          q: undefined,
                        })}
                        aria-current={tab === id ? "page" : undefined}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
          <div className="archive-tool">
            <div className="archive-tool-heading">
              <h2>{activeTool.label}</h2>
              {needsEquipment && roster.length > 0 && (
                <label className="archive-context">
                  <span>Hero</span>
                  <select aria-label="Hero" value={selectedHero?.id ?? ""} onChange={(e) => {
                    setManualClass(null);
                    setAllocation({});
                    setSelectedSlot(null);
                    setCompareItemId("");
                    setMessage(null);
                    void navigate({ search: (prev) => ({ ...prev, hero: e.target.value }) });
                  }}>
                    {roster.map((hero) => <option key={hero.id} value={hero.id}>{hero.firstName} {hero.lastName}</option>)}
                  </select>
                </label>
              )}
              {usesClass && <label className="archive-context"><span>Class</span>
                <select aria-label="Class" value={referenceClass ?? classSlug} onChange={(e) => setReferenceClass(e.target.value as ForeverClassSlug)}>
                  {FOREVER_CLASS_SLUGS.map((c) => <option key={c} value={c}>{CLASS_LABEL[c]}</option>)}
                </select>
              </label>}
            </div>
            {message && <p role="status" className="archive-status">{message}</p>}
            {needsEquipment && heroCtxQuery.isError && <p role="alert">Could not load this hero’s armory.</p>}
            <PanelErrorBoundary title={activeTool.label} key={tab}>
              {tab === "items" && <div className="archive-search">
                <ItemExplorer key={q ?? ""} initialQuery={q ?? ""} />
              </div>}
              {tab === "dungeons" && <DungeonIntel key={selectedHero?.id} hero={selectedHero ? {
                name: `${selectedHero.firstName} ${selectedHero.lastName}`,
                className: character?.className ?? selectedHero.className,
                spec: character?.spec ?? selectedHero.spec,
                level: character?.level ?? selectedHero.level,
                faction: character?.faction ?? selectedHero.faction,
                equipped: character ? equipped : null,
                equipmentPending: heroCtxQuery.isLoading,
              } : null} />}
              {tab === "sets" && <ItemSetsPanel equipped={equipped} />}
              {tab === "changes" && <ClassIntel className={CLASS_LABEL[referenceClass ?? classSlug]} limit={20} />}
              {tab === "spellbook" && <ClassSpellbook key={referenceClass ?? classSlug} className={CLASS_LABEL[referenceClass ?? classSlug]} />}
              {tab === "bis" && <BiSPanel className={CLASS_LABEL[classSlug]} spec={spec} level={level} />}
              {tab === "gaps" && (character ? <GearGapAnalysis className={CLASS_LABEL[classSlug]} spec={spec} level={level} equipped={equipped} />
                : <p className="intel-muted">{heroCtxQuery.isLoading ? "Loading equipment…" : "A current equipment snapshot is needed to compare this hero."}</p>)}
              {tab === "wishlist" && <WishlistPanel />}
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
                  <Input maxLength={80} value={buildName} onChange={(e) => setBuildName(e.target.value)} />
                </label>
                <div className="intel-actions" style={{ marginTop: 0 }}>
                  <Button
                    type="button"
                    size="sm"
                    disabled={Boolean(busy) || !buildName.trim()}
                    onClick={() => void saveCurrentTalentBuild(false)}
                  >
                    Save build
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={Boolean(busy) || !buildName.trim()}
                    onClick={() => void saveCurrentTalentBuild(true)}
                  >
                    <Copy className="size-3.5" />
                    Duplicate
                  </Button>
                  {mappedLive && mappedLive.matched > 0 && (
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
              {talentDataQuery.isError && <p role="alert">Could not load this class’s talent trees.</p>}
              {talentDataQuery.data && (
                <TalentCalculator
                  key={effectiveClass}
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
              key={selectedHero?.id}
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

          {tab === "builds" && (buildsQuery.isLoading || gearSetsQuery.isLoading) && <p role="status">Loading your saved plans…</p>}
          {tab === "builds" && ((buildsQuery.data && !buildsQuery.data.ok) || (gearSetsQuery.data && !gearSetsQuery.data.ok) || buildsQuery.isError || gearSetsQuery.isError) && <p role="alert">Some saved plans could not be loaded.</p>}
          {tab === "builds" && !buildsQuery.isLoading && !gearSetsQuery.isLoading && (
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
                <h2 className="intel-title text-base">Verified checklist</h2>

                <div className="mt-4 flex flex-wrap gap-4">
                  {character && <ProgressRing
                    value={gearFilled / Math.max(1, CORE_SLOTS.length)}
                    label="Core slots filled"
                  />}
                  {liveSummary.points != null && <ProgressRing
                    value={
                      liveSummary.points != null
                        ? liveSummary.points / Math.max(1, talentPointsForLevel(level))
                        : 0
                    }
                    label="Live talent spend"
                  />}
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
                      {character ? `${gearFilled}/${CORE_SLOTS.length}` : "Unavailable"}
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
                      {buildsQuery.data?.ok ? buildsQuery.data.builds.length : "—"}
                    </span>
                  </li>
                  <li className="eclipse-list-item">
                    <span>Personal gear targets</span>
                    <span className="ml-auto font-semibold">
                      {gearSetsQuery.data?.ok ? gearSetsQuery.data.sets.length : "—"}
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
            </section>
          )}

          {tab === "advisor" && (
            <section className="intel-panel">
              <h3 className="intel-title">Next steps</h3>
              <p className="intel-muted mt-2">
                Suggestions from your equipment, talents, and saved plans.
              </p>
              <ul className="mt-4 space-y-2">
                {advisorTips.map((tip) => (
                  <li key={tip.id}>
                    <button
                      type="button"
                      className="eclipse-list-item pressable w-full text-left"
                      onClick={() => {
                        if (tip.href === "/app/intelligence") {
                          const gearTip = ["empty-slots", "gear-full", "save-gear-set"].includes(tip.id);
                          setTab(gearTip ? "gear" : tip.id === "save-build" ? "builds" : "talents");
                        } else if (tip.href === "/onboarding/hero") void navigate({ to: "/onboarding/hero" });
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
            </PanelErrorBoundary>
          </div>
        </div>
        <footer className="archive-footer">
          <Link to="/app/settings" search={{ section: "sources" }}>Data sources <ArrowUpRight size={13} aria-hidden /></Link>
        </footer>
      </div>
    </AppShell>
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
  const [targetId, setTargetId] = useState<number | null>(null);
  const targetQuery = useCatalogItem(targetId);
  const target = targetQuery.data?.ok ? targetQuery.data.item : null;

  return (
    <div className="intel-grid-2">
      <section className="intel-panel">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="intel-title">Equipped slots</h3>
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

      </section>

      <section className="intel-panel">
        <h3 className="intel-title">Item comparison</h3>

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

            <form className="archive-target" onSubmit={(event) => {
              event.preventDefault();
              if (Number.isSafeInteger(compareItemId) && Number(compareItemId) > 0) setTargetId(Number(compareItemId));
            }}>
              <label className="intel-field">Compare with item ID
                <Input type="number" step={1} min={1} required value={compareItemId}
                  onChange={(event) => onCompareId(event.target.value === "" ? "" : Number(event.target.value))} />
              </label>
              <Button size="sm" type="submit" disabled={!compareItemId}>Compare</Button>
            </form>
            {targetId && <div className="archive-comparison" aria-live="polite">
              {targetQuery.isLoading && <p>Loading target item…</p>}
              {target?.hidden && <p>{target.note || "ForeverDB has no verified stats for this item."}</p>}
              {target && !target.hidden && <>
                <h4>{target.name}</h4>
                <dl><dt>Equipped item level</dt><dd>{selected.itemLevel ?? "Unknown"}</dd>
                  <dt>Target item level</dt><dd>{target.itemLevel ?? "Unknown"}</dd></dl>
                {target.stats?.length > 0 && <ul>{target.stats.map((stat) => <li key={stat.statId}>{stat.stat}: {stat.value}</li>)}</ul>}
              </>}
              {targetQuery.data && !targetQuery.data.ok && <p>{targetQuery.data.reason}</p>}
              {targetQuery.isError && <p>Could not load target details.</p>}
              <WowheadItemLink itemId={targetId} name="Target on Wowhead" />
            </div>}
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

        <Input
          value={libraryFilter}
          onChange={(e) => setLibraryFilter(e.target.value)}
          placeholder="Filter builds and gear sets…"
          aria-label="Filter library"
          className="mt-2"
        />
      </section>
      <details className="archive-import">
        <summary>Import a shared build</summary>
        <p className="intel-muted mt-1">
          Paste a token from another player. Private notes and hero links are never included.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            value={importToken}
            onChange={(e) => onImportToken(e.target.value)}
            aria-label="Shared build token" placeholder="Share token"
            className="min-w-[12rem] flex-1"
          />
          <Button type="button" size="sm" disabled={importBusy} onClick={onImportShared}>
            {importBusy ? <Loader2 className="size-3.5 animate-spin" /> : null}
            Import
          </Button>
        </div>
      </details>

      <div className="intel-grid-2">
      <section className="intel-panel">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-gold" aria-hidden />
          <div>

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

