import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Compact confirm/cancel strip for destructive or dual-choice actions. */
export function ConfirmStrip({
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busy,
  onConfirm,
  onCancel,
  className,
  tone = "danger",
}: {
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
  tone?: "danger" | "neutral";
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm",
        tone === "danger"
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-border/60 bg-background/60 text-foreground",
        className,
      )}
      role="alertdialog"
    >
      <span className="min-w-0 flex-1">{message}</span>
      <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={tone === "danger" ? "destructive" : "default"}
        disabled={busy}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </div>
  );
}

export function ConfirmStripActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}
