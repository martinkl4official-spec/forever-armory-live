import { Link } from "@tanstack/react-router";
import { Plus, Search, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

/** Compact mobile quick-launch cluster for the Home command center. */
export function QuickFab({
  heroId,
  className,
}: {
  heroId?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "eclipse-fab fixed bottom-[max(5.5rem,calc(var(--safe-bottom)+4.5rem))] right-[max(1rem,var(--safe-right))] z-(--layer-chrome) flex flex-col gap-2 sm:hidden",
        className,
      )}
    >
      <Link
        to="/lookup"
        viewTransition
        className="pressable grid size-12 place-items-center rounded-full border border-border/60 bg-card/95 text-primary shadow-float backdrop-blur"
        aria-label="Lookup"
      >
        <Search className="size-4" />
      </Link>
      <Link
        to="/app/intelligence"
        {...(heroId
          ? { search: { tab: "talents" as const, hero: heroId } }
          : { search: { tab: "talents" as const } })}
        viewTransition
        className="pressable grid size-12 place-items-center rounded-full border border-border/60 bg-card/95 text-primary shadow-float backdrop-blur"
        aria-label="Talents"
      >
        <Sparkles className="size-4" />
      </Link>
      <Link
        to="/onboarding/hero"
        viewTransition
        className="pressable grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow"
        aria-label="Add hero"
      >
        <Plus className="size-5" />
      </Link>
    </div>
  );
}
