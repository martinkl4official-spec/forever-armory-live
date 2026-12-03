import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { AuthPanel, type AuthMode } from "@/components/journey/AuthPanel";
import { JourneyBackdrop } from "@/components/journey/JourneyBackdrop";
import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { guardJourney } from "@/lib/journey-guard";

const searchSchema = z.object({
  mode: z.enum(["register", "login"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  // First-time visitors may skip the welcome screen via "Log in".
  beforeLoad: () => guardJourney(["auth", "welcome"]),
  head: () => ({ meta: [{ title: "Enter Azeroth — WoW Forever" }] }),
  component: AuthScreen,
});

function AuthScreen() {
  const { mode = "register" } = Route.useSearch();
  const navigate = useNavigate({ from: "/auth" });

  function changeMode(next: AuthMode) {
    navigate({ search: { mode: next }, replace: true });
  }

  return (
    <main className="armory-scroll relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-background pt-(--safe-top)">
      <JourneyBackdrop dim />
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[var(--content-width)] items-center py-5 sm:py-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-4 flex flex-col items-center gap-2">
            <JourneyEmblem className="w-14 shrink-0 sm:w-16" />
            <span className="font-display text-sm font-bold tracking-wide sm:text-base">
              Forever Armory
            </span>
          </div>
          <AuthPanel mode={mode} onModeChange={changeMode} />
        </div>
      </div>
    </main>
  );
}
