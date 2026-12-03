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
}): JourneyStep {
  if (input.signedIn) return input.heroCount > 0 ? "app" : "choose-hero";
  return input.welcomeSeen ? "auth" : "welcome";
}
