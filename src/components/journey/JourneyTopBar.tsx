import { Link } from "@tanstack/react-router";
import { Bell, Command, Search, Settings } from "lucide-react";

import type { Profile } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

import { JourneyEmblem } from "./JourneyEmblem";
import { PlayerBadge } from "./PlayerBadge";
import { SignOutButton } from "./SignOutButton";

export function JourneyTopBar({
  profile,
  onOpenLookup,
  onOpenAlerts,
  alertCount = 0,
}: {
  profile: Profile | null;
  onOpenLookup?: () => void;
  onOpenAlerts?: () => void;
  alertCount?: number;
}) {
  return (
    <header className="eclipse-topbar">
      <div className="eclipse-topbar-inner">
        <Link
          to="/app"
          viewTransition
          aria-label="Go to Home"
          className="pressable flex min-h-11 shrink-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <JourneyEmblem className="w-9 sm:w-11" />
          <span className="hidden font-display text-sm tracking-wide text-foreground sm:inline">
            Forever Armory
          </span>
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            className="pressable hidden size-10 place-items-center rounded-lg border border-border/50 bg-background/40 text-muted-foreground hover:text-foreground md:grid"
            onClick={() => window.dispatchEvent(new Event("eclipse:open-palette"))}
            aria-label="Open command palette"
            title="Ctrl/Cmd+K"
          >
            <Command className="size-4" aria-hidden />
          </button>
          {onOpenLookup && (
            <button
              type="button"
              className="pressable grid size-10 place-items-center rounded-lg border border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
              onClick={onOpenLookup}
              aria-label="Character lookup"
            >
              <Search className="size-4" aria-hidden />
            </button>
          )}
          {onOpenAlerts && (
            <button
              type="button"
              className="pressable relative grid size-10 place-items-center rounded-lg border border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
              onClick={onOpenAlerts}
              aria-label="Notifications"
            >
              <Bell className="size-4" aria-hidden />
              {alertCount > 0 && (
                <span
                  className={cn(
                    "absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive",
                    "shadow-[0_0_8px_color-mix(in_oklab,var(--destructive)_70%,transparent)]",
                  )}
                  aria-hidden
                />
              )}
            </button>
          )}
          <Link
            to="/app/settings"
            viewTransition
            aria-label="Settings"
            className="pressable grid size-10 place-items-center rounded-lg border border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
          >
            <Settings className="size-4" aria-hidden />
          </Link>
          {profile && <PlayerBadge profile={profile} />}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
