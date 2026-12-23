import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { BookOpen, ChevronDown, Copy, Search } from "lucide-react";

import { CopyToast, useCopyToast } from "@/components/eclipse/CopyToast";
import { copyText } from "@/lib/eclipse-clipboard";
import { Input } from "@/components/ui/input";
import { CLASS_LABEL } from "@/components/intelligence/intel-utils";
import { loadLearningClassAsync } from "@/lib/learning/load-class";
import type { LearningClassData } from "@/lib/learning/types";
import {
  filterLearningAbilities,
  findLearningTarget,
  learningPath,
  type LearningLevelView,
} from "@/lib/learning/room";
import type { LearningLearnTag, LearningRank } from "@/lib/learning/types";
import {
  FOREVER_CLASS_SLUGS,
  classNameToSlug,
  wowheadForeverSpellUrl,
  zamIconUrl,
  type ForeverClassSlug,
} from "@/lib/intelligence/types";

export interface LearningHeroContext {
  id: string;
  name: string;
  className: string | null;
  level: number | null;
}

const LEARN_LABEL: Record<LearningLearnTag, string> = {
  talent: "Talent",
  portal: "Portal trainer",
  tome: "Tome, quest, or drop",
  untrained: "Learn place unavailable",
  quest: "Class quest",
};

function field(label: string, value: string | null): string {
  return `${label}: ${value ?? "unavailable"}`;
}

function notableSource(sourceNote: string | null, gameBuild: string): string | null {
  if (!sourceNote) return null;
  if (sourceNote === `game client ${gameBuild}`) return null;
  return sourceNote;
}

function RankDetails({
  rank,
  current,
  href,
  gameBuild,
  onOpen,
}: {
  rank: LearningRank;
  current: boolean;
  href: string;
  gameBuild: string;
  onOpen: (event: MouseEvent<HTMLAnchorElement>, spell: string) => void;
}) {
  const spell = String(rank.spellId);
  const source = notableSource(rank.sourceNote, gameBuild);
  return (
    <li id={`learning-spell-${spell}`} className="learning-rank" data-current={current}>
      <a
        href={href}
        aria-current={current ? "true" : undefined}
        onClick={(event) => onOpen(event, spell)}
      >
        {[
          rank.rank ?? "Unranked",
          rank.level != null ? `Level ${rank.level}` : "Level unavailable",
          `Spell ${rank.spellId}`,
          rank.learnTag ? LEARN_LABEL[rank.learnTag] : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </a>
      <p>{rank.description ?? "Description unavailable"}</p>
      <ul className="learning-rank-stats">
        <li>{field("School", rank.school)}</li>
        <li>{field("Cost", rank.cost)}</li>
        <li>{field("Range", rank.range)}</li>
        <li>{field("Cast", rank.castTime)}</li>
        <li>{field("Cooldown", rank.cooldown)}</li>
        <li>{field("Spell power", rank.spellPower)}</li>
        {!rank.icon && <li>Icon unavailable</li>}
        {rank.extra?.map((line, index) => (
          <li key={`${index}-${line}`}>{line}</li>
        ))}
        {source && <li>Source note: {source}</li>}
      </ul>
      {rank.icon && (
        <img src={zamIconUrl(rank.icon, "medium")} width={36} height={36} alt="" decoding="async" />
      )}
      <p>
        <a href={wowheadForeverSpellUrl(rank.spellId)} target="_blank" rel="noreferrer">
          Wowhead
        </a>
      </p>
    </li>
  );
}

export function LearningRoom({
  hero,
  classSlug,
  spell,
  onClassChange,
  onOpenSpell,
  roomEntrance,
}: {
  roomEntrance?: ReactNode;
  hero: LearningHeroContext | null;
  classSlug: ForeverClassSlug;
  spell: string | undefined;
  onClassChange: (classSlug: ForeverClassSlug) => void;
  onOpenSpell: (spell: string) => void;
}) {
  const copy = useCopyToast();
  const [search, setSearch] = useState("");
  const [levelView, setLevelView] = useState<LearningLevelView>(
    hero?.level != null ? "mine" : "all",
  );
  const [manual, setManual] = useState<{ spell: string | undefined; id: string | null } | null>(
    null,
  );
  const [corpus, setCorpus] = useState<LearningClassData | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    setCorpus(undefined);
    void loadLearningClassAsync(classSlug)
      .then((loaded) => {
        if (!cancelled) setCorpus(loaded);
      })
      .catch(() => {
        if (!cancelled) setCorpus(null);
      });
    return () => {
      cancelled = true;
    };
  }, [classSlug]);
  const heroLevel = hero?.level ?? null;
  const canFilterLevel = heroLevel != null;
  const view = canFilterLevel ? levelView : "all";
  const abilities = corpus?.abilities ?? [];
  const target = findLearningTarget(abilities, spell);
  const items = filterLearningAbilities(abilities, { search, view, heroLevel, spell });
  const openId = manual && manual.spell === spell ? manual.id : (target?.ability.id ?? null);
  const heroClass = hero?.className ? classNameToSlug(hero.className) : null;
  const covered = FOREVER_CLASS_SLUGS.map((slug) => CLASS_LABEL[slug]).join(", ");

  useEffect(() => {
    if (!spell) return;
    const node = document.getElementById(
      /^\d+$/.test(spell) ? `learning-spell-${spell}` : `learning-ability-${spell}`,
    );
    if (typeof node?.scrollIntoView === "function") node.scrollIntoView({ block: "nearest" });
  }, [spell, openId]);

  function openSpell(event: MouseEvent<HTMLAnchorElement>, next: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    onOpenSpell(next);
  }

  function hrefFor(nextSpell: string) {
    return learningPath({ hero: hero?.id, classSlug, spell: nextSpell });
  }

  return (
    <section className="learning-room" aria-label="Learning Room">
      <header className="lodge-scene learning-scene">
        <div className="lodge-scene-copy">
          <h1>Learning Room</h1>
          {hero && <p>{heroSummary(hero)}</p>}
          {heroClass && heroClass !== classSlug && hero && (
            <p>
              Browsing {CLASS_LABEL[classSlug]}. The selected hero stays {hero.name}.
            </p>
          )}
        </div>
        {roomEntrance}
      </header>

      <div className="learning-workspace">
        <aside className="learning-reference" aria-label="Class reference">
          <div className="learning-toolbar">
            <label>
              Class
              <select
                aria-label="Class"
                value={classSlug}
                onChange={(event) => {
                  const next = classNameToSlug(event.target.value);
                  if (next) onClassChange(next);
                }}
              >
                {FOREVER_CLASS_SLUGS.map((slug) => (
                  <option key={slug} value={slug}>
                    {CLASS_LABEL[slug]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {corpus && canFilterLevel && (
            <div className="catalog-toolbar" role="group" aria-label="Level view">
              <button
                type="button"
                className="min-h-11 rounded-md border px-3 text-sm"
                aria-pressed={view === "mine"}
                onClick={() => setLevelView("mine")}
              >
                At my level
              </button>
              <button
                type="button"
                className="min-h-11 rounded-md border px-3 text-sm"
                aria-pressed={view === "all"}
                onClick={() => setLevelView("all")}
              >
                All levels
              </button>
              <p>Using level {heroLevel}.</p>
            </div>
          )}
          {corpus && !canFilterLevel && (
            <p role="status">
              {hero
                ? `Level filtering is unavailable because ${hero.name}'s level is unknown.`
                : "Level filtering is unavailable until a hero level is known."}
            </p>
          )}

          {corpus && (
            <div className="learning-class-notes">
              <h2>{CLASS_LABEL[classSlug]}</h2>
              {corpus.role && <p>{corpus.role}</p>}
              <details>
                <summary>Coverage</summary>
                <p>{corpus.coverageNote}</p>
                {corpus.coverageGaps.length > 0 && (
                  <ul>
                    {corpus.coverageGaps.map((gap) => (
                      <li key={gap}>{gap}</li>
                    ))}
                  </ul>
                )}
              </details>
            </div>
          )}
        </aside>

        <div className="learning-book">
          <header className="learning-book-header">
            <h2>
              <BookOpen size={20} aria-hidden /> Spellbook
            </h2>
            <label className="learning-search">
              <span>Search abilities</span>
              <Search size={16} aria-hidden />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search abilities"
                disabled={!corpus}
              />
            </label>
          </header>
          {corpus === undefined && <p role="status">Loading the local spellbook…</p>}
          {corpus === null && (
            <p role="status">
              No local spellbook for {CLASS_LABEL[classSlug]} yet. Checked-in spellbooks: {covered}.
            </p>
          )}

          {corpus && (
            <>
              {items.length === 0 && (
                <p role="status">
                  {search.trim() ? "No abilities match." : "No abilities at your level."}
                </p>
              )}
              <ul className="catalog-list">
                {items.map((item) => {
                  const expanded = openId === item.ability.id;
                  const icon = item.ability.ranks.find((rank) => rank.icon)?.icon ?? null;
                  const panelId = `learning-ranks-${item.ability.id}`;
                  return (
                    <li key={item.ability.id} id={`learning-ability-${item.ability.id}`}>
                      <button
                        type="button"
                        className="catalog-list-action"
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        onClick={() =>
                          setManual({
                            spell,
                            id: expanded ? null : item.ability.id,
                          })
                        }
                      >
                        {icon && (
                          <img
                            src={zamIconUrl(icon, "medium")}
                            width={36}
                            height={36}
                            alt=""
                            decoding="async"
                          />
                        )}
                        <span>
                          <strong>{item.ability.name}</strong>
                          <small>
                            {[
                              item.ability.line ?? "Line unavailable",
                              item.ability.talentGranted ? "Talent" : null,
                              rankSummary(item.ranks.length, view),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                        </span>
                        <ChevronDown size={16} aria-hidden />
                      </button>
                      {expanded && (
                        <div id={panelId} className="catalog-dungeon-detail break-words">
                          <p className="learning-tip">
                            {item.ability.whenUseful ?? "When to use (local note): unavailable"}
                          </p>
                          <div className="learning-share">
                            <a
                              href={hrefFor(item.ability.id)}
                              onClick={(event) => openSpell(event, item.ability.id)}
                            >
                              Direct link
                            </a>
                            <button
                              type="button"
                              aria-label="Copy ability link"
                              onClick={async () => {
                                const url = new URL(
                                  hrefFor(item.ability.id),
                                  window.location.origin,
                                );
                                copy.flash(
                                  (await copyText(url.href))
                                    ? "Link copied."
                                    : "Could not copy link.",
                                );
                              }}
                            >
                              {copy.message === "Link copied." ? (
                                <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                                  <path
                                    className="lodge-check"
                                    d="m5 12 4 4L19 6"
                                    pathLength="1"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                  />
                                </svg>
                              ) : (
                                <Copy size={17} aria-hidden />
                              )}
                            </button>
                            <CopyToast message={copy.message} />
                          </div>
                          {item.linkNote === "above-level" && heroLevel != null && (
                            <p role="status">
                              This rank is above level {heroLevel}, so it stays visible from the
                              link.
                            </p>
                          )}
                          {item.linkNote === "level-unavailable" && (
                            <p role="status">
                              This rank’s level is unavailable, so it stays visible from the link.
                            </p>
                          )}
                          {item.ranks.length === 0 && <p role="status">No ranks at your level.</p>}
                          <ul>
                            {item.ranks.map((rank) => (
                              <RankDetails
                                key={rank.spellId}
                                rank={rank}
                                current={spell === String(rank.spellId)}
                                href={hrefFor(String(rank.spellId))}
                                gameBuild={corpus.gameBuild}
                                onOpen={openSpell}
                              />
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="catalog-note">
                Spell text from <a href={corpus.sourceUrl}>Talents Forever</a> ({corpus.license}),
                checked {corpus.checked}, build {corpus.gameBuild}. This room reads a local copy and
                does not call ForeverDB.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function heroSummary(hero: LearningHeroContext): string {
  const level = hero.level != null ? `Level ${hero.level}` : "Level unavailable";
  const className = hero.className ?? "Class unavailable";
  return `${hero.name} · ${level} · ${className}`;
}

function rankSummary(count: number, view: LearningLevelView): string {
  const noun = count === 1 ? "rank" : "ranks";
  return view === "mine" ? `${count} ${noun} at your level` : `${count} ${noun}`;
}
