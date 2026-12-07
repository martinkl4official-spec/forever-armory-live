import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const HINTS = [
  { keys: "?", label: "Open this shortcut sheet" },
  { keys: "Ctrl/Cmd+K", label: "Command palette" },
  { keys: "g h", label: "Go Home" },
  { keys: "g r", label: "Go Heroes" },
  { keys: "g i", label: "Go Intelligence" },
  { keys: "g s", label: "Go Social" },
  { keys: "g c", label: "Compare heroes" },
  { keys: "g l", label: "Lookup" },
  { keys: "g ,", label: "Settings" },
];

/** Desktop shortcut help (?). Navigation chords are documented; actual routing uses AppTabs. */
export function KeyboardHints() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent variant="center">
        <DialogHeader>
          <DialogTitle>Keyboard</DialogTitle>
          <DialogDescription>Eclipse desktop hints. Touch users can ignore this sheet.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {HINTS.map((h) => (
            <li key={h.keys} className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{h.label}</span>
              <kbd className="rounded border border-border/70 bg-background px-2 py-0.5 font-mono text-xs">
                {h.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
