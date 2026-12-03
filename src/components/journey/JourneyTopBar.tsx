import { Link } from "@tanstack/react-router";

import type { Profile } from "@/lib/journey-types";

import { JourneyEmblem } from "./JourneyEmblem";
import { PlayerBadge } from "./PlayerBadge";
import { SignOutButton } from "./SignOutButton";

export function JourneyTopBar({ profile }: { profile: Profile | null }) {
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <Link
        to="/app"
        viewTransition
        aria-label="Go to Home"
        className="rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <JourneyEmblem className="w-9 sm:w-10" />
      </Link>
      <div className="flex min-w-0 items-center gap-2">
        {profile && <PlayerBadge profile={profile} />}
        <SignOutButton />
      </div>
    </header>
  );
}
