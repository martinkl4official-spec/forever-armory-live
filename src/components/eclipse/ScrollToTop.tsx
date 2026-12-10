import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

/** Scrolls Eclipse scroll containers to top on pathname changes. */
export function ScrollToTop() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const nodes = document.querySelectorAll(
      ".rb-content, .public-page, .eclipse-scroll, .hero-scroll, .armory-scroll, .intel-scroll",
    );
    nodes.forEach((node) => {
      if (node instanceof HTMLElement) node.scrollTop = 0;
    });
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
