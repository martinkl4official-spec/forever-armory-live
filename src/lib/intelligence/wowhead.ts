const SCRIPT_ID = "forever-wowhead-power";
const BOOT_ID = "forever-wowhead-boot";

declare global {
  interface Window {
    $WowheadPower?: { refreshLinks?: () => void };
    whTooltips?: Record<string, unknown>;
  }
}

/** Load official Wowhead Power.js once; safe no-op on failure. */
export function ensureWowheadPower(): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById(BOOT_ID)) {
    const boot = document.createElement("script");
    boot.id = BOOT_ID;
    boot.text = "window.whTooltips=window.whTooltips||{colorLinks:true,iconizeLinks:true,renameLinks:true};";
    document.head.appendChild(boot);
  }
  if (document.getElementById(SCRIPT_ID)) {
    refreshWowheadLinks();
    return;
  }
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.src = "https://wow.zamimg.com/widgets/power.js";
  script.async = true;
  script.onerror = () => {
    /* Widget failure must not break Armory */
  };
  script.onload = () => refreshWowheadLinks();
  document.head.appendChild(script);
}

export function refreshWowheadLinks(): void {
  try {
    window.$WowheadPower?.refreshLinks?.();
  } catch {
    /* ignore */
  }
}
