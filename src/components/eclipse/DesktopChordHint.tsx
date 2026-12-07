import { InlineKbd } from "@/components/eclipse/InlineKbd";

/** Subtle desktop-only chord reminder for chrome footers. */
export function DesktopChordHint() {
  return (
    <p className="eclipse-desktop-hint mt-4 text-center">
      Keyboard: <InlineKbd>?</InlineKbd> hints · <InlineKbd>Ctrl/Cmd+K</InlineKbd> palette ·{" "}
      <InlineKbd>g</InlineKbd> then letter to jump
    </p>
  );
}
