import { Link } from "@tanstack/react-router";

import type { Profile } from "@/lib/journey-types";

import { JourneyEmblem } from "./JourneyEmblem";
import { PlayerBadge } from "./PlayerBadge";
import { SignOutButton } from "./SignOutButton";

export function JourneyTopBar({ profile }: { profile: Profile | null }) {
  return (
    <header className="armory-chrome relative shrink-0 pt-(--safe-top)">
      <div className="mx-auto flex w-full items-center justify-between gap-2 py-1 sm:gap-4 sm:py-2">
        <Link
          to="/app"
          viewTransition
          aria-label="Go to Home"
          className="pressable flex min-h-11 shrink-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <JourneyEmblem className="w-10 sm:w-12" />
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          {profile && <PlayerBadge profile={profile} />}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
