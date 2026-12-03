import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { guardJourney } from "@/lib/journey-guard";

const searchSchema = z.object({
  first: z.string().optional(),
  last: z.string().optional(),
});

/** Entry gate: sends every visitor to the step of the journey they belong in. */
export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  beforeLoad: async ({ search }) => {
    // Keep old shared armory links (/?first=..&last=..) working.
    if (search.first && search.last) {
      throw redirect({ to: "/lookup", search: { first: search.first, last: search.last } });
    }
    await guardJourney([]);
  },
});
