import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/app/items")({
  validateSearch: z.object({
    q: z.string().trim().max(100).optional().catch(undefined),
    section: z.enum(["items", "dungeons"]).catch("items"),
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/app/intelligence",
      search: { tab: search.section, q: search.q },
      replace: true,
    });
  },
});
