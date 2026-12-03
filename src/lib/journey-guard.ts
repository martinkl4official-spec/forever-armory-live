import { redirect } from "@tanstack/react-router";

import { JOURNEY_PATHS, resolveJourneyStep, type JourneyStep } from "./journey-gate";
import { getJourneyState } from "./journey.functions";

/**
 * Route `beforeLoad` guard: lets the visitor through only if their journey step is
 * in `allowed`, otherwise redirects them to where they belong. Exposes the journey
 * state to the route as `context.journey`.
 */
export async function guardJourney(allowed: readonly JourneyStep[]) {
  const journey = await getJourneyState();
  if (!journey.configured) throw redirect({ to: "/lookup" });

  const step = resolveJourneyStep({
    welcomeSeen: journey.welcomeSeen,
    signedIn: journey.user !== null,
    heroCount: journey.heroCount,
  });
  if (!allowed.includes(step)) throw redirect({ to: JOURNEY_PATHS[step] });

  return { journey };
}
