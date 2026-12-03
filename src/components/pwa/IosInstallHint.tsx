import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

import { isStandaloneDisplay } from "@/lib/pwa";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "fa-ios-install-hint-dismissed";

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/i.test(ua);
  const excluded = /CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Android/i.test(ua);
  return iOS && webkit && !excluded;
}

/** Soft, dismissible tip for adding Forever Armory to the iPhone Home Screen. */
export function IosInstallHint({ className }: { className?: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandaloneDisplay() || !isIosSafari()) return;
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {
      /* private mode */
    }
    setVisible(true);
  }, []);

  if (!visible) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  }

  return (
    <aside
      className={cn(
        "panel-ascended relative flex items-start gap-3 px-3 py-3 text-left text-xs text-muted-foreground sm:text-sm",
        className,
      )}
      aria-label="Install on iPhone"
    >
      <p className="min-w-0 flex-1 leading-relaxed">
        Install Forever Armory: tap{" "}
        <Share className="mx-0.5 inline size-3.5 text-primary" aria-hidden /> Share, then{" "}
        <span className="font-semibold text-foreground">Add to Home Screen</span>.
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="pressable grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
        aria-label="Dismiss install tip"
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}
