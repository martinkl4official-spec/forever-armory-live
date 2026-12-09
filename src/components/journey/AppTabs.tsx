import { Link } from "@tanstack/react-router";
import { BookOpen, House, Shield, Users } from "lucide-react";

const tabs = [
  { to: "/app", label: "Home", icon: House, id: "home" },
  { to: "/app/heroes", label: "Heroes", icon: Shield, id: "heroes" },
  { to: "/app/intelligence", label: "Intelligence", icon: BookOpen, id: "intelligence" },
  { to: "/app/social", label: "Social", icon: Users, id: "social" },
] as const;

export type AppArea = (typeof tabs)[number]["id"] | "settings";
export function AppTabs({ active, socialBadge = 0 }: { active: AppArea; socialBadge?: number }) {
  return (
    <nav aria-label="Primary" className="rb-nav">
      {tabs.map(({ to, label, icon: Icon, id }) => (
        <Link key={id} to={to} activeOptions={{ exact: true }} aria-current={active === id ? "page" : undefined} data-selected={active === id} viewTransition>
          <Icon size={17} strokeWidth={1.6} aria-hidden />
          <span>{label}</span>
          {id === "social" && socialBadge > 0 && <span className="rb-count" aria-label={`${socialBadge} pending invitations`}>{socialBadge > 9 ? "9+" : socialBadge}</span>}
        </Link>
      ))}
    </nav>
  );
}
