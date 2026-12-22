export type JourneyStep = "welcome" | "auth" | "choose-hero" | "app";

export const JOURNEY_PATHS = {
  welcome: "/welcome",
  auth: "/auth",
  "choose-hero": "/onboarding/hero",
  app: "/app",
} as const satisfies Record<JourneyStep, string>;

export const WELCOME_COOKIE = "journey_welcome_seen";

/**
 * Where a visitor belongs. Signed-in players never see the welcome screen again;
 * signed-out visitors see it once, then go straight to login.
 */
export function resolveJourneyStep(input: {
  welcomeSeen: boolean;
  signedIn: boolean;
  heroCount: number;
  unavailable?: boolean;
}): JourneyStep {
  // A failed roster or auth read must not look like a new account or a signed-out visit.
  if (input.unavailable && input.signedIn) return "app";
  if (input.signedIn) return input.heroCount > 0 ? "app" : "choose-hero";
  return input.welcomeSeen ? "auth" : "welcome";
}
