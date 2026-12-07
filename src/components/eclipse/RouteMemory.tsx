import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

import { rememberEclipseRoute } from "@/lib/eclipse-last-route";

/** Persists last Eclipse app route for resume hints. */
export function RouteMemory() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    rememberEclipseRoute(pathname);
  }, [pathname]);
  return null;
}
