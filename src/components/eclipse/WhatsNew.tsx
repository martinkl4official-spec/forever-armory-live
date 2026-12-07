import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const KEY = "fa-eclipse-whats-new-v1";

/** One-time Eclipse intro for returning players after the redesign. */
export function WhatsNew() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) === "1") return;
      setOpen(true);
    } catch {
      /* private mode */
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : dismiss())}>
      <DialogContent variant="sheet">
        <DialogHeader>
          <DialogTitle>Welcome to Eclipse</DialogTitle>
          <DialogDescription>
            Forever Armory just leveled up — same Forever data, denser companion experience.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>Command-center Home with Advisor and activity journal</li>
          <li>Intelligence Progression, dungeon placeholders, share import</li>
          <li>Settings, hero compare, warband hero strip, desktop shortcuts (?)</li>
        </ul>
        <Button type="button" className="mt-2" onClick={dismiss}>
          Enter Eclipse
        </Button>
      </DialogContent>
    </Dialog>
  );
}
