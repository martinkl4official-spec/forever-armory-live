import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Compass, GraduationCap, Search, Settings, UserRound } from "lucide-react";

import { BrandMark } from "@/components/eclipse/BrandMark";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Profile } from "@/lib/journey-types";
import { AppTabs, type AppArea } from "./AppTabs";
import { PlayerBadge } from "./PlayerBadge";
import { SignOutButton } from "./SignOutButton";

export function JourneyTopBar({
  profile,
  active,
  socialBadge = 0,
  hero,
  accountPortrait,
}: {
  profile: Profile | null;
  active?: AppArea;
  socialBadge?: number;
  hero?: string | undefined;
  accountPortrait?: ReactNode;
}) {
  const routeHero = useRouterState({
    select: ({ location }) => {
      const value: unknown = Reflect.get(location.search, "hero");
      return typeof value === "string" ? value : undefined;
    },
  });
  const learningHero = hero ?? routeHero;
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <header className="rb-bar">
      <div className="rb-bar-inner">
        <Link to="/app" viewTransition aria-label="Forever Armory home">
          <BrandMark subtitle={active ? "Project Azeroth" : undefined} />
        </Link>
        {active && <AppTabs active={active} socialBadge={socialBadge} hero={learningHero} />}
        <div className="rb-bar-actions">
          {active && (
            <Link
              to="/app/learning"
              search={{ hero: learningHero }}
              viewTransition
              className="rb-learning-compact"
              aria-label="Learning Room"
              aria-current={active === "learning" ? "page" : undefined}
            >
              <GraduationCap size={19} aria-hidden />
              <span>Learn</span>
            </Link>
          )}
          <button
            type="button"
            className="rb-icon-button"
            aria-label="Search the armory"
            title="Find a page or tool (Ctrl/Cmd+K)"
            onClick={() => window.dispatchEvent(new Event("eclipse:open-palette"))}
          >
            <Search size={19} aria-hidden />
            <span>Search</span>
          </button>
          <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                className="rb-account"
                data-selected={active === "settings" || undefined}
                aria-label="Open account menu"
              >
                <UserRound size={16} aria-hidden />
                {accountPortrait && <span className="rb-account-art">{accountPortrait}</span>}
                <span className="rb-account-name">{profile?.username ?? "Account"}</span>
                <ChevronDown size={13} aria-hidden />
              </button>
            </DialogTrigger>
            <DialogContent variant="sheet" className="rb-account-sheet">
              <DialogHeader>
                <DialogTitle>Account</DialogTitle>
                <DialogDescription className="sr-only">
                  Player ID, settings and sign out.
                </DialogDescription>
              </DialogHeader>
              {profile && <PlayerBadge profile={profile} />}
              <Link
                to="/app/settings"
                aria-current={active === "settings" ? "page" : undefined}
                onClick={() => setAccountOpen(false)}
              >
                <Settings size={17} />
                Settings
              </Link>
              <Link to="/lookup" onClick={() => setAccountOpen(false)}>
                <Compass size={17} />
                Character lookup
              </Link>
              <SignOutButton />
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
