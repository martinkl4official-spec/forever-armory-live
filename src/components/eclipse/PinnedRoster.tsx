import { Link } from "@tanstack/react-router";
import { Pin } from "lucide-react";

import type { Hero } from "@/lib/journey-types";

export function PinnedRoster({ heroes }: { heroes: Hero[] }) {
  if (heroes.length === 0) return null;
  return (
    <section aria-label="Pinned heroes" className="animate-fade-up [--delay:70ms]">
      <p className="eclipse-kicker mb-2 flex items-center gap-1.5">
        <Pin className="size-3" aria-hidden />
        Pinned
      </p>
      <div className="eclipse-chip-row">
        {heroes.map((hero) => (
          <Link
            key={hero.id}
            to="/app/heroes"
            search={{ hero: hero.id }}
            viewTransition
            className="eclipse-chip pressable"
          >
            {hero.firstName}
            {hero.level != null ? ` · ${hero.level}` : ""}
          </Link>
        ))}
      </div>
    </section>
  );
}
