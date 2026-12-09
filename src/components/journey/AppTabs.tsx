import { Link } from "@tanstack/react-router";
import { Home, Sparkles, Swords, Users } from "lucide-react";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

const TABS = [
  { to: "/app", label: "Home", icon: Home, id: "home" },
  { to: "/app/heroes", label: "Heroes", icon: Swords, id: "heroes" },
  { to: "/app/intelligence", label: "Intel", icon: Sparkles, id: "intelligence" },
  { to: "/app/social", label: "Social", icon: Users, id: "social" },
] as const;

export function AppTabs({
  active,
  socialBadge = 0,
}: {
  active: "home" | "heroes" | "intelligence" | "social";
  socialBadge?: number;
}) {
  const index = Math.max(
    0,
    TABS.findIndex((tab) => tab.id === active),
  );

  return (
    <nav
      aria-label="App"
      className="eclipse-tabs [view-transition-name:app-tabs]"
    >
      <div className="eclipse-tabs-grid">
        <span
          aria-hidden
          className="eclipse-tabs-indicator"
          style={{ "--tab-index": index } as CSSProperties}
        />
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.id === active;
          const badge = tab.id === "social" && socialBadge > 0 ? socialBadge : 0;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              viewTransition
              aria-current={selected ? "page" : undefined}
              className={cn("eclipse-tab pressable", selected && "is-active")}
            >
              <Icon className="size-4 shrink-0 sm:size-3.5" aria-hidden />
              <span className="truncate">{tab.label}</span>
              {badge > 0 && (
                <span className="eclipse-tab-badge" aria-label={`${badge} notifications`}>
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
