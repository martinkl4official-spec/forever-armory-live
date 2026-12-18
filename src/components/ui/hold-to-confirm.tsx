import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";

const HOLD_MS = 850;

export function HoldToConfirm({
  disabled,
  onConfirm,
  children,
}: {
  disabled?: boolean;
  onConfirm: () => void;
  children: string;
}) {
  const pointer = useRef<{ id: number; started: number } | null>(null);
  const [holding, setHolding] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!holding) return;
    const timeout = window.setTimeout(() => setReady(true), HOLD_MS);
    return () => window.clearTimeout(timeout);
  }, [holding]);

  function cancel() {
    pointer.current = null;
    setHolding(false);
    setReady(false);
  }

  return (
    <Button
      type="button"
      variant="destructive"
      className="hold-confirm"
      disabled={disabled}
      data-holding={holding}
      style={{ "--hold-duration": `${HOLD_MS}ms` } as CSSProperties}
      aria-label={children}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || disabled) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { id: event.pointerId, started: performance.now() };
        setHolding(true);
      }}
      onPointerMove={(event) => {
        if (pointer.current?.id !== event.pointerId) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          cancel();
      }}
      onPointerUp={(event) => {
        const active = pointer.current;
        if (!active || active.id !== event.pointerId) return;
        cancel();
        if (!disabled && performance.now() - active.started >= HOLD_MS) onConfirm();
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onBlur={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (event.detail === 0 && !disabled) onConfirm();
      }}
    >
      <span>
        {holding
          ? ready
            ? "Release to confirm"
            : "Keep holding"
          : `Hold to ${children.toLowerCase()}`}
      </span>
    </Button>
  );
}
