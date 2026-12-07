import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function onlineSnapshot() {
  return navigator.onLine;
}

/** Shows a compact banner when the browser reports offline. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, onlineSnapshot, () => true);
  if (online) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden />
      You&apos;re offline. Cached screens may still work; live Blizzard refresh needs a connection.
    </div>
  );
}
