import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";

import { OfflineBanner } from "@/components/eclipse/OfflineBanner";
import { AppTabs } from "@/components/journey/AppTabs";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Profile } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

export function AppShell({
  profile,
  active,
  children,
  socialBadge = 0,
  wide = false,
  className,
  alerts = [],
}: {
  profile: Profile | null;
  active: "home" | "heroes" | "intelligence" | "social";
  children: ReactNode;
  socialBadge?: number;
  wide?: boolean;
  className?: string;
  alerts?: { id: string; title: string; detail: string; href?: string }[];
}) {
  const [lookupOpen, setLookupOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  return (
    <div className={cn("eclipse-shell eclipse-root", className)}>
      <a href="#eclipse-main" className="eclipse-skip-link">
        Skip to content
      </a>
      <div className="eclipse-shell-body">
        <JourneyTopBar
          profile={profile}
          alertCount={socialBadge}
          onOpenLookup={() => setLookupOpen(true)}
          onOpenAlerts={() => setAlertsOpen(true)}
        />
        <div className="eclipse-scroll">
          <div className={cn("eclipse-stage", wide && "is-wide")} id="eclipse-main">
            <div className="mb-3">
              <OfflineBanner />
            </div>
            {children}
          </div>
        </div>
        <AppTabs active={active} socialBadge={socialBadge} />
      </div>

      <Dialog open={lookupOpen} onOpenChange={setLookupOpen}>
        <DialogContent variant="sheet">
          <DialogHeader>
            <DialogTitle>Character lookup</DialogTitle>
            <DialogDescription>
              Open the Forever armory lookup for any EU character slug.
            </DialogDescription>
          </DialogHeader>
          <Link
            to="/lookup"
            viewTransition
            className="pressable eclipse-pulse"
            onClick={() => setLookupOpen(false)}
          >
            <span className="eclipse-action-icon">
              <Search className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm text-foreground">Open Lookup</strong>
              <span className="block text-xs text-muted-foreground">
                Search firstname-lastname on Forever EU
              </span>
            </span>
          </Link>
        </DialogContent>
      </Dialog>

      <Dialog open={alertsOpen} onOpenChange={setAlertsOpen}>
        <DialogContent variant="sheet">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>Friend requests and Let’s Play invites.</DialogDescription>
          </DialogHeader>
          {alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">You are clear — no pending social alerts.</p>
          ) : (
            <ul className="eclipse-list">
              {alerts.map((a) => (
                <li key={a.id}>
                  {a.href ? (
                    <Link
                      to={a.href as "/app/social"}
                      viewTransition
                      className="eclipse-list-item pressable"
                      onClick={() => setAlertsOpen(false)}
                    >
                      <span className="min-w-0 flex-1">
                        <strong className="block text-sm text-foreground">{a.title}</strong>
                        <span className="block text-xs text-muted-foreground">{a.detail}</span>
                      </span>
                    </Link>
                  ) : (
                    <div className="eclipse-list-item">
                      <span className="min-w-0 flex-1">
                        <strong className="block text-sm text-foreground">{a.title}</strong>
                        <span className="block text-xs text-muted-foreground">{a.detail}</span>
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
