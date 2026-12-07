import { Copy } from "lucide-react";

import { CopyToast, useCopyToast } from "@/components/eclipse/CopyToast";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/eclipse-clipboard";
import { formatPlayerId } from "@/lib/player-id";

export function CopyPlayerId({ playerId }: { playerId: string }) {
  const toast = useCopyToast();
  const formatted = formatPlayerId(playerId);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono tracking-wider text-foreground">{formatted}</span>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-8 gap-1 px-2"
        onClick={() =>
          void copyText(formatted).then((ok) =>
            toast.flash(ok ? "Player ID copied." : "Could not copy."),
          )
        }
      >
        <Copy className="size-3.5" aria-hidden />
        Copy
      </Button>
      <CopyToast message={toast.message} />
    </div>
  );
}
