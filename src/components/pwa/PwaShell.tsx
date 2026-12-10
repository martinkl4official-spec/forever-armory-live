import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";

import { applyStandaloneClass, registerServiceWorker } from "@/lib/pwa";
import { cn } from "@/lib/utils";

/**
 * Installs the service worker, marks standalone display mode, keeps hero queries
 * fresh on focus/reconnect, and surfaces a non-blocking offline banner.
 */
export function PwaShell({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    applyStandaloneClass();
    const media = window.matchMedia("(display-mode: standalone)");
    const onMode = () => applyStandaloneClass();
    media.addEventListener?.("change", onMode);

    void registerServiceWorker();

    const syncOnline = () => setOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);

    const refreshLiveData = () => {
      if (!navigator.onLine) return;
      void queryClient.invalidateQueries({ queryKey: ["hero-armory"] });
      void queryClient.invalidateQueries({ queryKey: ["my-heroes"] });
      void queryClient.invalidateQueries({ queryKey: ["social-snapshot"] });
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") refreshLiveData();
    };

    window.addEventListener("online", refreshLiveData);
    window.addEventListener("focus", refreshLiveData);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      media.removeEventListener?.("change", onMode);
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
      window.removeEventListener("online", refreshLiveData);
      window.removeEventListener("focus", refreshLiveData);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [queryClient]);

  return (
    <>
      <div
        aria-hidden={!offline}
        role="status"
        aria-live="polite"
        className={cn(
          "fa-offline-banner pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 transition-transform duration-300",
          offline ? "translate-y-0" : "-translate-y-[120%]",
        )}
      >
        <div className="pointer-events-auto mt-[max(0.5rem,var(--safe-top))] flex max-w-md items-center gap-2 rounded-xl border border-border/70 bg-background/95 px-3 py-2 text-xs text-foreground shadow-float backdrop-blur">
          <WifiOff className="size-3.5 shrink-0 text-destructive" aria-hidden />
          <span>You're offline. Live hero and equipment updates pause until you're back.</span>
        </div>
      </div>
      {children}
    </>
  );
}
