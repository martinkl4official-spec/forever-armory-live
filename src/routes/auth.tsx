import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { AuthPanel, type AuthMode } from "@/components/journey/AuthPanel";
import { PublicHeader } from "@/components/journey/PublicHeader";
import { guardJourney } from "@/lib/journey-guard";

const searchSchema = z.object({
  mode: z.enum(["register", "login"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  beforeLoad: () => guardJourney(["auth", "welcome"]),
  head: () => ({ meta: [{ title: "Account — Forever Armory" }] }),
  component: AuthScreen,
});

function AuthScreen() {
  const { mode = "register" } = Route.useSearch();
  const navigate = useNavigate({ from: "/auth" });

  function changeMode(next: AuthMode) {
    navigate({ search: { mode: next }, replace: true });
  }

  return (
    <div className="public-page">
      <PublicHeader account />
      <main className="public-wrap public-auth">
        <div className="public-auth-art" aria-hidden="true">
          <img src="/art/armory-pass.webp" alt="" />
        </div>
        <AuthPanel mode={mode} onModeChange={changeMode} />
      </main>
    </div>
  );
}
