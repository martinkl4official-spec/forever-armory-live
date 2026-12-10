/** Client-side PWA helpers for Forever Armory (iPhone installable web app). */

export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  const media = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    "standalone" in navigator &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return media || iosStandalone;
}

export function applyStandaloneClass() {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("fa-standalone", isStandaloneDisplay());
}

/**
 * Register the root service worker. Prefers network for navigations/data so
 * deployments and character refreshes stay current; only shells static assets.
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;

  try {
    const alreadyControlled = Boolean(navigator.serviceWorker.controller);
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });

    // Check for updates when the installed app returns to the foreground.
    const check = () => {
      registration.update().catch(() => {});
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") check();
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!alreadyControlled || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    if (registration.waiting) {
      registration.waiting.postMessage("SKIP_WAITING");
    }

    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          worker.postMessage("SKIP_WAITING");
        }
      });
    });

    return registration;
  } catch (error) {
    console.warn("Service worker registration failed", error);
    return null;
  }
}
