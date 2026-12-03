import { useEffect, useState, useSyncExternalStore } from "react";

import {
  persistVisualQuality,
  resolveVisualQuality,
  type VisualQuality,
} from "@/lib/ascension";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onChange = () => onStoreChange();
  mq.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getServerSnapshot(): VisualQuality {
  return "medium";
}

/** Live visual-quality budget for decorative effects. */
export function useVisualQuality(): {
  quality: VisualQuality;
  setQuality: (q: VisualQuality) => void;
  documentVisible: boolean;
} {
  const quality = useSyncExternalStore(
    subscribe,
    () => resolveVisualQuality(),
    getServerSnapshot,
  );
  const [documentVisible, setDocumentVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setDocumentVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return {
    quality,
    setQuality: (q) => {
      persistVisualQuality(q);
      window.dispatchEvent(new Event("storage"));
    },
    documentVisible,
  };
}
