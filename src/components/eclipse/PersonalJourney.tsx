/**
 * Personal Journey — hero milestone timeline, activity log.
 */
import { useState } from "react";
import { CheckCircle2, Flag, PlusCircle, Trash2, Trophy } from "lucide-react";

import {
  addMilestone,
  formatMilestoneDate,
  loadMilestones,
  milestoneIcon,
  removeMilestone,
  type Milestone,
  type MilestoneType,
} from "@/lib/eclipse-journey";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MILESTONE_TYPES: { value: MilestoneType; label: string }[] = [
  { value: "level", label: "Level up" },
  { value: "item", label: "Got item" },
  { value: "dungeon", label: "Dungeon clear" },
  { value: "talent", label: "Talent change" },
  { value: "custom", label: "Custom" },
];

interface PersonalJourneyProps {
  heroId: string;
  heroName: string;
}

export function PersonalJourney({ heroId, heroName }: PersonalJourneyProps) {
  const [milestones, setMilestones] = useState<Milestone[]>(() =>
    loadMilestones(heroId),
  );
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [type, setType] = useState<MilestoneType>("custom");

  function handleAdd() {
    const t = title.trim();
    if (!t) return;
    const updated = addMilestone(heroId, type, t, detail.trim());
    setMilestones(updated);
    setTitle("");
    setDetail("");
    setAdding(false);
  }

  function handleRemove(id: string) {
    removeMilestone(id);
    setMilestones(loadMilestones(heroId));
  }

  return (
    <section className="intel-panel space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-gold shrink-0" aria-hidden />
          <div>
            <p className="intel-kicker">Personal Journey</p>
            <h2 className="intel-title text-base">{heroName}'s milestones</h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className={cn(
            "intel-chip pressable flex items-center gap-1 text-[11px]",
            adding && "border-primary/50 bg-primary/10 text-primary",
          )}
        >
          <PlusCircle className="size-3" />
          {adding ? "Cancel" : "Add"}
        </button>
      </div>

      {adding && (
        <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {MILESTONE_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={cn(
                  "eclipse-chip pressable text-[11px]",
                  type === t.value && "border-primary/60 bg-primary/15 text-primary",
                )}
              >
                {milestoneIcon(t.value)} {t.label}
              </button>
            ))}
          </div>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Milestone title…"
            maxLength={80}
            onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
          />
          <Input
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Details (optional)…"
            maxLength={200}
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!title.trim()}
            className="intel-chip is-primary w-full justify-center"
          >
            <CheckCircle2 className="size-3.5 mr-1" />
            Save milestone
          </button>
        </div>
      )}

      {milestones.length === 0 && !adding && (
        <p className="intel-muted">
          No milestones yet. Add your first achievement — level ups, big drops, dungeon clears.
        </p>
      )}

      <ol className="relative space-y-3 pl-5">
        <div className="absolute left-2 top-0 bottom-0 w-px bg-border/40" aria-hidden />
        {milestones.map((m) => (
          <li key={m.id} className="relative">
            <span
              className="absolute -left-[13px] top-1 size-3 rounded-full border-2 border-background bg-primary"
              aria-hidden
            />
            <div className="rounded-lg border border-border/40 bg-background/60 px-3 py-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {milestoneIcon(m.type)}{" "}
                    {m.title}
                  </p>
                  {m.detail && (
                    <p className="text-xs text-muted-foreground mt-0.5">{m.detail}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {formatMilestoneDate(m.achievedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(m.id)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove milestone: ${m.title}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {milestones.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          {milestones.length} milestone{milestones.length === 1 ? "" : "s"} · Device-local storage
        </p>
      )}
    </section>
  );
}
