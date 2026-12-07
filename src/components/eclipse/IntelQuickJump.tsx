import { Link } from "@tanstack/react-router";

const LINKS = [
  { tab: "overview" as const, label: "Overview" },
  { tab: "talents" as const, label: "Talents" },
  { tab: "gear" as const, label: "Gear" },
  { tab: "builds" as const, label: "Builds" },
  { tab: "progression" as const, label: "Progress" },
  { tab: "advisor" as const, label: "Advisor" },
];

export function IntelQuickJump({ heroId }: { heroId?: string }) {
  return (
    <div className="eclipse-chip-row" aria-label="Intelligence shortcuts">
      {LINKS.map((link) => (
        <Link
          key={link.tab}
          to="/app/intelligence"
          search={heroId ? { tab: link.tab, hero: heroId } : { tab: link.tab }}
          viewTransition
          className="eclipse-chip pressable"
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
}
