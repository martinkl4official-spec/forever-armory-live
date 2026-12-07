import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";

/**
 * Desktop "g then letter" navigation chords.
 * Ignored while typing in inputs.
 */
export function NavChords() {
  const navigate = useNavigate();
  const armed = useRef(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    function clearArm() {
      armed.current = false;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
    }

    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (!armed.current && e.key.toLowerCase() === "g") {
        armed.current = true;
        timer.current = window.setTimeout(clearArm, 900);
        return;
      }

      if (!armed.current) return;
      const key = e.key.toLowerCase();
      clearArm();
      if (key === "h") void navigate({ to: "/app", viewTransition: true });
      if (key === "r") void navigate({ to: "/app/heroes", viewTransition: true });
      if (key === "i") void navigate({ to: "/app/intelligence", viewTransition: true });
      if (key === "s") void navigate({ to: "/app/social", viewTransition: true });
      if (key === "c") void navigate({ to: "/app/compare", viewTransition: true });
      if (key === "l") void navigate({ to: "/lookup", viewTransition: true });
      if (key === ",") void navigate({ to: "/app/settings", viewTransition: true });
    }

    window.addEventListener("keydown", onKey);
    return () => {
      clearArm();
      window.removeEventListener("keydown", onKey);
    };
  }, [navigate]);

  return null;
}
