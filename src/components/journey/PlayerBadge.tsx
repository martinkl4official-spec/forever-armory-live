import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { formatPlayerId } from "@/lib/player-id";
import type { Profile } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

/** Username + copyable Player ID, the player's social identity. */
export function PlayerBadge({ profile, className }: { profile: Profile; className?: string }) {
  const [copied, setCopied] = useState(false);
  const playerId = formatPlayerId(profile.playerId);

  async function copy() {
    try {
      await navigator.clipboard.writeText(playerId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <div className="min-w-0 text-right">
        <p className="truncate text-sm font-semibold leading-tight text-foreground">
          {profile.username}
        </p>
        <p className="truncate font-mono text-[10px] tracking-wider text-muted-foreground">
          {playerId}
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Player ID copied" : "Copy Player ID"}
        className="pressable flex size-11 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background/60 text-muted-foreground hover:border-primary/60 hover:text-primary"
      >
        {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Player ID copied" : ""}
      </span>
    </div>
  );
}
