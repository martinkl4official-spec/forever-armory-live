import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BookOpen, Bookmark, ChevronRight, Flag, History, Mail, Pin, Search, Shield } from "lucide-react";

import { AppShell } from "@/components/eclipse/AppShell";
import { QuickFab } from "@/components/eclipse/QuickFab";
import { IosInstallHint } from "@/components/pwa/IosInstallHint";
import { formatShortDate } from "@/components/intelligence/intel-utils";
import { buildAdvisorTips, countCoreEquipped } from "@/lib/eclipse-advisor";
import { dismissTip, loadDismissedTips } from "@/lib/eclipse-dismissed-tips";
import { loadMilestones, type Milestone } from "@/lib/eclipse-journey";
import { loadPinnedHeroIds } from "@/lib/eclipse-pins";
import { loadEclipseSettings } from "@/lib/eclipse-settings";
import { loadWishlist, type WishlistEntry } from "@/lib/eclipse-wishlist";
import { listMyHeroes } from "@/lib/heroes.functions";
import { getHeroIntelligenceContext, listMyGearSets, listMyTalentBuilds } from "@/lib/intelligence.functions";
import { guardJourney } from "@/lib/journey-guard";
import type { Hero } from "@/lib/journey-types";
import { getSocialSnapshot } from "@/lib/social.functions";
import "@/styles/personal-rebirth.css";

export const Route = createFileRoute("/app/")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Home — Forever Armory" }] }),
  component: HomeHub,
});

function HomeHub() {
  const { journey } = Route.useRouteContext();
  const list = useServerFn(listMyHeroes);
  const loadSocial = useServerFn(getSocialSnapshot);
  const loadSets = useServerFn(listMyGearSets);
  const [compact, setCompact] = useState(false);
  const [hideFab, setHideFab] = useState(false);
  const [pins, setPins] = useState<string[]>([]);
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);

  useEffect(() => {
    const settings = loadEclipseSettings();
    setCompact(settings.compactHome || settings.density === "compact");
    setHideFab(settings.hideFab);
    setPins(loadPinnedHeroIds());
    setWishlist(loadWishlist());
    setMilestones(loadMilestones());
  }, []);

  const heroes = useQuery({ queryKey: ["my-heroes"], queryFn: () => list(), staleTime: 30_000 });
  const social = useQuery({ queryKey: ["social-snapshot"], queryFn: () => loadSocial(), staleTime: 15_000 });
  const sets = useQuery({ queryKey: ["intel-gear-sets"], queryFn: () => loadSets(), staleTime: 60_000 });
  const roster = heroes.data ?? [];
  const primary = roster.find(h => h.isPrimary) ?? roster[0];
  const pinned = roster.filter(h => pins.includes(h.id));
  const recent = milestones.find(m => m.heroId === primary?.id);
  const targets = (sets.data?.sets ?? []).filter(set => !set.heroId || set.heroId === primary?.id)
    .map(set => ({ set, items: Object.values(set.slots) }))
    .filter(({ items }) => items.some(item => !item.obtained));
  const requests = social.data?.requests.filter(r => r.direction === "incoming").length ?? 0;
  const invites = social.data?.incomingInvites.length ?? 0;
  const unread = requests + invites;
  return <AppShell profile={journey.profile} active="home" wide socialBadge={unread}>
    <div className="personal-page personal-home" data-compact={compact || undefined}>
      <header className="personal-home-heading">
        <h1>{journey.profile ? <>Welcome back, {journey.profile.username}.</> : "Welcome back."}</h1>
        <HomeSearch />
      </header>

      <section className="personal-banner" aria-label="Primary hero">
        <img className="personal-banner-art" src="/art/armory-pass.webp" alt="" fetchPriority="high" />
        <div className="personal-banner-copy">
          {heroes.isPending ? <p role="status">Loading your hero…</p>
            : heroes.isError && !heroes.data ? <><h2>Your heroes</h2><p>Your roster could not load.</p>
              <button type="button" className="personal-cta" onClick={() => void heroes.refetch()}>Retry</button></>
            : primary ? <>
              <p className="personal-eyebrow"><span aria-hidden />Primary hero</p>
              <h2>{primary.firstName} {primary.lastName}</h2>
              <p className="personal-hero-meta">{[primary.level != null && `Level ${primary.level}`, primary.race, primary.className].filter(Boolean).join(" · ")}</p>
              <Link to="/app/heroes" search={{ hero: primary.id }} className="personal-cta">Open armory <ArrowRight size={16} aria-hidden /></Link>
            </> : <>
              <h2>Choose your hero</h2>
              <p>Find your character on Forever EU to start your armory.</p>
              <Link to="/onboarding/hero" className="personal-cta">Find a hero <ArrowRight size={16} aria-hidden /></Link>
            </>}
        </div>
      </section>

      <div className="personal-home-columns">
        <section>
          <div className="personal-section-head"><h2 className="personal-section-title">Your pursuits</h2>
            <Link to="/app/intelligence" search={{ tab: "builds", ...(primary && { hero: primary.id }) }}>Saved plans <ArrowRight size={14} aria-hidden /></Link>
          </div>
          {targets.slice(0, 2).map(({ set, items }) => <Link key={set.id} className="personal-line-link" to="/app/intelligence"
            search={{ tab: "builds", ...(primary && { hero: primary.id }) }}>
            <LineContent icon={<Shield />} title={set.name} detail={`${items.filter(i => i.obtained).length} of ${items.length} target items collected`} />
          </Link>)}
          {wishlist.length > 0 && <Link className="personal-line-link" to="/app/intelligence" search={{ tab: "wishlist" }}>
            <LineContent icon={wishlist[0]?.iconUrl ? <img src={wishlist[0].iconUrl} alt="" /> : <Bookmark />}
              title={wishlist[0]?.itemName ?? "Item wishlist"} detail={`Item wishlist · ${wishlist.length} saved`} />
          </Link>}
          {!sets.isPending && !sets.data?.ok && <p className="personal-muted" role="status">Your saved gear targets are unavailable.</p>}
          {sets.isPending && <p className="personal-muted" role="status">Loading gear targets…</p>}
          {!targets.length && !wishlist.length && !sets.isPending && <Link className="personal-line-link" to="/app/intelligence" search={{ tab: "items" }}>
            <LineContent icon={<Bookmark />} title="Find an item to pursue" detail="Save items to your wishlist as you explore." />
          </Link>}
          {primary && <HomeAdvisor hero={primary} gearSetCount={sets.data?.ok ? sets.data.sets.length : null} />}
        </section>

        <section>
          <div className="personal-section-head"><h2 className="personal-section-title">Field journal</h2></div>
          {unread > 0 && <Link to="/app/social" search={{ section: "invitations" }} className="personal-line-link">
            <LineContent icon={<Mail />} title={`${unread} pending invitation${unread === 1 ? "" : "s"}`} detail="Review your friend requests and play invitations." />
          </Link>}
          {primary && <Link className="personal-line-link" to="/app/heroes" search={{ hero: primary.id, view: "journey" }}>
            <LineContent icon={<Flag />} title={recent?.title ?? "Record a milestone"}
              detail={recent ? `${primary.firstName} · ${formatShortDate(recent.achievedAt)}` : `Add a memorable drop or first clear to ${primary.firstName}’s journey.`} />
          </Link>}
          {!primary && !unread && <p className="personal-muted">Your hero’s milestones and invitations appear here.</p>}
          {social.isError && !social.data && <p className="personal-muted" role="status">Invitations could not load. <Link to="/app/social">Open Social</Link></p>}
          {primary && <EquipmentHistory hero={primary} />}
        </section>
      </div>
      {pinned.length > 0 && <section className="personal-pinned">
        <h2><Pin size={14} aria-hidden /> Pinned heroes</h2>
        {pinned.map(h => <Link key={h.id} to="/app/heroes" search={{ hero: h.id }}>{h.firstName} {h.lastName}<ChevronRight size={13} aria-hidden /></Link>)}
      </section>}
      <IosInstallHint />
      {!hideFab && <QuickFab {...(primary && { heroId: primary.id })} />}
    </div>
  </AppShell>;
}

function LineContent({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return <><span className="personal-line-icon" aria-hidden>{icon}</span>
    <span className="personal-line-body"><strong>{title}</strong><small>{detail}</small></span><ChevronRight size={16} aria-hidden /></>;
}

function HomeSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (q.trim()) void navigate({ to: "/app/items", search: { section: "items", q: q.trim() } });
  }
  return <form className="personal-search" role="search" aria-label="Item search" onSubmit={submit}>
    <Search size={16} aria-hidden /><input type="search" value={q} aria-label="Search items" placeholder="Search items…" onChange={e => setQ(e.target.value)} />
    <button type="submit" disabled={!q.trim()} aria-label="Find items"><ArrowRight size={16} /></button>
  </form>;
}

function useLiveContext(heroId: string, enabled: boolean) {
  const load = useServerFn(getHeroIntelligenceContext);
  return useQuery({ queryKey: ["intel-hero-ctx", heroId], queryFn: () => load({ data: { heroId } }), enabled, staleTime: 60_000 });
}

function HomeAdvisor({ hero, gearSetCount }: { hero: Hero; gearSetCount: number | null }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => { setDismissed(loadDismissedTips()); }, []);
  const ctx = useLiveContext(hero.id, open);
  const listBuilds = useServerFn(listMyTalentBuilds);
  const builds = useQuery({ queryKey: ["intel-talent-builds"], queryFn: () => listBuilds(), enabled: open, staleTime: 60_000 });
  const live = ctx.data?.ok ? ctx.data : null;
  const tips = buildAdvisorTips({
    hasHero: true, level: live?.character?.level ?? hero.level, itemLevel: live?.character?.itemLevel ?? hero.itemLevel,
    equippedCount: live?.character?.items.length ? countCoreEquipped(live.character.items) : null,
    liveTalentState: live?.liveTalents.state ?? null,
    liveTalentPoints: live?.liveTalents.state === "loaded" ? live.liveTalents.trees.reduce((sum, tree) => sum + tree.spentPoints, 0) : null,
    gearSetCount, talentBuildCount: builds.data?.ok ? builds.data.builds.length : null, socialAlerts: 0,
  }).filter(t => !dismissed.includes(t.id));
  const tip = tips[0];
  return <details className="personal-details" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary><BookOpen size={16} aria-hidden /> Hero advice</summary>
    {open && (ctx.isPending || builds.isPending ? <p role="status">Reading your hero’s profile…</p>
      : <>
        {!live && <p role="status">Live character details are unavailable.</p>}
        {tip ? <div className="personal-tip"><strong>{tip.title}</strong><p>{tip.detail}</p>
          <div className="personal-inline-actions"><Link to={tip.href ?? "/app/intelligence"}
            search={tip.href === "/app/intelligence" ? { tab: tip.id.includes("talent") || tip.id === "save-build" ? "talents" : "gear", hero: hero.id } : { hero: hero.id }}>
            Open {tip.href === "/app/compare" ? "comparison" : tip.href === "/app/heroes" ? "armory" : "tool"} <ArrowRight size={13} aria-hidden /></Link>
            <button type="button" onClick={() => setDismissed(dismissTip(tip.id))}>Dismiss</button>
          </div></div> : <p>You’re caught up on your available advice.</p>}
      </>)}
  </details>;
}

function EquipmentHistory({hero}: {hero: Hero}) {
  const [open, setOpen] = useState(false);
  const ctx = useLiveContext(hero.id, open);
  const history = ctx.data?.ok ? ctx.data.equipmentHistory : null;
  return <details className="personal-details" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary><History size={16} aria-hidden /> Equipment history</summary>
    {open && (ctx.isPending ? <p role="status">Loading equipment history…</p> : history ? <>
      {history.length ? <ul>{history.slice(0, 5).map(snap => <li key={snap.id}>{formatShortDate(snap.capturedAt)}
        <span>{snap.itemLevel != null ? `Item level ${snap.itemLevel}` : `${snap.items.length} equipped`}</span></li>)}</ul> : <p>Your first equipment snapshot will appear here.</p>}
      <Link to="/app/intelligence" search={{ tab: "gear", hero: hero.id }}>Open gear history <ArrowRight size={14} aria-hidden /></Link>
    </> : <p role="status">Equipment history is unavailable. <button onClick={() => void ctx.refetch()}>Retry</button></p>)}
  </details>;
}
