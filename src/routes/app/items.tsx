/**
 * Items route — full ForeverDB item explorer and search.
 */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AppShell } from "@/components/eclipse/AppShell";
import { ItemExplorer } from "@/components/eclipse/ItemExplorer";
import { DungeonIntel } from "@/components/eclipse/DungeonIntel";
import { guardJourney } from "@/lib/journey-guard";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  section: z.enum(["items", "dungeons"]).catch("items"),
});

export const Route = createFileRoute("/app/items")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Item Explorer — Forever Armory Eclipse" }] }),
  component: ItemsPage,
});

function ItemsPage() {
  const { journey } = Route.useRouteContext();
  const { q, section: initialSection } = Route.useSearch();
  const [section, setSection] = useState<"items" | "dungeons">(initialSection);

  return (
    <AppShell profile={journey.profile} active="home">
      <div className="space-y-4">
        <header className="animate-fade-up">
          <p className="eclipse-kicker">ForeverDB · Live game data</p>
          <h1 className="eclipse-title">Item Explorer</h1>
          <p className="eclipse-sub">
            Search every item in WoW: Forever — stats, sources, BiS info, and dungeon loot maps.
          </p>
        </header>

        <div className="flex gap-2">
          {(["items", "dungeons"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              className={cn(
                "eclipse-chip pressable capitalize",
                section === s && "border-primary/60 bg-primary/15 text-primary",
              )}
            >
              {s === "items" ? "Item Search" : "Dungeons & Raids"}
            </button>
          ))}
        </div>

        {section === "items" && (
          <section className="eclipse-panel">
            <p className="eclipse-kicker mb-3">Search</p>
            <ItemExplorer initialQuery={q ?? ""} />
          </section>
        )}

        {section === "dungeons" && <DungeonIntel />}
      </div>
    </AppShell>
  );
}
