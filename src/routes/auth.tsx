import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { AuthPanel, type AuthMode } from "@/components/journey/AuthPanel";
import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { guardJourney } from "@/lib/journey-guard";

const searchSchema = z.object({
  mode: z.enum(["register", "login"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["auth", "welcome"]),
  head: () => ({ meta: [{ title: "Enter Azeroth — Forever Armory Eclipse" }] }),
  component: AuthScreen,
});

function AuthScreen() {
  const { mode = "register" } = Route.useSearch();
  const navigate = useNavigate({ from: "/auth" });

  function changeMode(next: AuthMode) {
    navigate({ search: { mode: next }, replace: true });
  }

  return (
    <main className="eclipse-welcome eclipse-root">
      <div className="eclipse-welcome-aurora" aria-hidden />
      <div className="eclipse-welcome-content">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-5 flex flex-col items-center gap-2 text-center">
            <JourneyEmblem className="w-16 sm:w-18" />
            <p className="eclipse-brand-tag">Eclipse</p>
            <h1 className="font-display text-2xl tracking-wide text-foreground">Forever Armory</h1>
            <p className="text-sm text-muted-foreground">
              {mode === "login" ? "Return to your warband." : "Create your Player ID and begin."}
            </p>
          </div>
          <div className="eclipse-panel">
            <AuthPanel mode={mode} onModeChange={changeMode} />
          </div>
        </div>
      </div>
    </main>
  );
}
