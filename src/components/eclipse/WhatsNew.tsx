import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const KEY = "fa-eclipse-whats-new-v2";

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
          <DialogTitle>Eclipse deepens</DialogTitle>
          <DialogDescription>
            Same Forever data — command palette, pinned heroes, export tools, and denser Intelligence.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>Ctrl/Cmd+K command palette · g-chords · ? hints</li>
          <li>Pin favorites on Heroes · copy / share / export / print armory</li>
          <li>Settings accents, density, focus mode, hide FAB</li>
          <li>Advisor stays rule-based — never fabricated BiS</li>
        </ul>
        <Button type="button" className="mt-2" onClick={dismiss}>
          Continue
        </Button>
      </DialogContent>
    </Dialog>
  );
}
