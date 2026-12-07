/** Subtle desktop-only chord reminder for chrome footers. */
export function DesktopChordHint() {
  return (
    <p className="eclipse-desktop-hint mt-4 text-center">
      Keyboard: <kbd className="rounded border border-border/50 px-1 font-mono text-[10px]">?</kbd>{" "}
      hints ·{" "}
      <kbd className="rounded border border-border/50 px-1 font-mono text-[10px]">Ctrl/Cmd+K</kbd>{" "}
      palette · <kbd className="rounded border border-border/50 px-1 font-mono text-[10px]">g</kbd>{" "}
      then letter to jump
    </p>
  );
}
