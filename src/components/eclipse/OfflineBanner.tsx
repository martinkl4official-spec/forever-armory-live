import { useEffect, useState, useSyncExternalStore } from "react";
import { Wifi, WifiOff } from "lucide-react";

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

/** Shows a compact banner when the browser reports offline + brief back-online flash. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, onlineSnapshot, () => true);
  const [restored, setRestored] = useState(false);
  const [seenOffline, setSeenOffline] = useState(false);

  useEffect(() => {
    if (!online) {
      setSeenOffline(true);
      setRestored(false);
      return;
    }
    if (!seenOffline) return;
    setRestored(true);
    const id = window.setTimeout(() => setRestored(false), 2200);
    return () => window.clearTimeout(id);
  }, [online, seenOffline]);

  if (!online) {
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

  if (!restored) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100"
    >
      <Wifi className="size-4 shrink-0" aria-hidden />
      Back online. You can refresh armory and Intelligence again.
    </div>
  );
}
