import { useEffect, useState } from "react";

/** Ephemeral status toast for copy/share actions. */
export function useCopyToast(durationMs = 1600) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(null), durationMs);
    return () => window.clearTimeout(id);
  }, [message, durationMs]);

  return {
    message,
    flash: (next: string) => setMessage(next),
  } as const;
}

export function CopyToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="text-[11px] text-primary" role="status" aria-live="polite">
      {message}
    </p>
  );
}
