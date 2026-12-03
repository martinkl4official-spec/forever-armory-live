import { Link } from "@tanstack/react-router";
import { Home, Swords, Users } from "lucide-react";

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
      className="relative z-20 flex shrink-0 gap-1 border-b border-border/50 bg-background/70 px-2 py-1.5 backdrop-blur-md sm:px-3"
    >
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
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm",
              selected
                ? "bg-gold text-primary-foreground shadow-glow"
                : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
