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
    <main className="relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-background px-4">
      <JourneyBackdrop dim />
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-sm flex-col items-center justify-center py-6">
        <JourneyEmblem className="mb-3 w-14 shrink-0 sm:mb-4 sm:w-16" />
        <AuthPanel mode={mode} onModeChange={changeMode} />
      </div>
    </main>
  );
}
