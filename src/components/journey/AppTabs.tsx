import { Link } from "@tanstack/react-router";
import { Home, Swords, Users } from "lucide-react";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

const TABS = [
  { to: "/app", label: "Home", icon: Home, id: "home" },
  { to: "/app/heroes", label: "Heroes", icon: Swords, id: "heroes" },
  { to: "/app/social", label: "Social", icon: Users, id: "social" },
] as const;

export function AppTabs({ active }: { active: "home" | "heroes" | "social" }) {
  return (
    <nav
      aria-label="App"
      className="armory-chrome relative shrink-0 [view-transition-name:app-tabs]"
    >
      <div className="relative grid w-full grid-cols-3 py-1">
        <span
          aria-hidden
          className="app-tabs-indicator absolute inset-y-1.5 left-0 w-1/3 rounded-lg bg-gold"
          style={{ "--tab-index": TABS.findIndex((tab) => tab.id === active) } as CSSProperties}
        />
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.id === active;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              viewTransition
              aria-current={selected ? "page" : undefined}
              className={cn(
                "pressable relative inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold sm:gap-2 sm:text-sm",
                selected
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
