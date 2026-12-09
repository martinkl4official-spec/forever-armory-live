import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each([
    ["/", "/"],
    ["/welcome", "/welcome"],
    ["/auth", "/auth"],
    ["/lookup", "/lookup"],
    ["/onboarding/hero", "/onboarding/hero"],
    ["/app", "/app/"],
    ["/app/heroes", "/app/heroes"],
    ["/app/social", "/app/social"],
    ["/app/intelligence", "/app/intelligence"],
    ["/app/compare", "/app/compare"],
    ["/app/settings", "/app/settings"],
    ["/app/items", "/app/items"],
  ])("matches a page for %s", (path, routeId) => {
    const leaf = router.matchRoutes(path).at(-1)?.routeId;

    expect(leaf).not.toBe(rootRouteId);
    expect(leaf).toBe(routeId);
  });
});
