import { useState } from "react";
import { Copy, Download, Printer, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  characterLookupUrl,
  copyText,
  downloadTextFile,
} from "@/lib/eclipse-clipboard";

type ArmoryToolsProps = {
  firstName: string;
  lastName: string;
  className?: string | null | undefined;
  level?: number | null | undefined;
  itemLevel?: number | null | undefined;
  realm?: string | null | undefined;
};

export function ArmoryTools({
  firstName,
  lastName,
  className,
  level,
  itemLevel,
  realm,
}: ArmoryToolsProps) {
  const [toast, setToast] = useState<string | null>(null);

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }

  async function copyLink() {
    const url = characterLookupUrl(firstName, lastName);
    const ok = await copyText(url);
    flash(ok ? "Lookup link copied." : "Could not copy link.");
  }

  async function shareLink() {
    const url = characterLookupUrl(firstName, lastName);
    const title = `${firstName} ${lastName} — Forever Armory`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        flash("Shared.");
        return;
      }
    } catch {
      /* user cancel or unsupported */
    }
    const ok = await copyText(url);
    flash(ok ? "Lookup link copied." : "Share unavailable.");
  }

  function exportSheet() {
    const lines = [
      `# ${firstName} ${lastName}`,
      `Realm: ${realm ?? "Forever"}`,
      `Class: ${className ?? "—"}`,
      `Level: ${level ?? "—"}`,
      `Item level: ${itemLevel ?? "—"}`,
      `Lookup: ${characterLookupUrl(firstName, lastName)}`,
      "",
      "Exported from Forever Armory Eclipse. Verified Blizzard Forever profile only — no fabricated BiS.",
    ];
    downloadTextFile(
      `${firstName}-${lastName}-armory.txt`.toLowerCase().replace(/\s+/g, "-"),
      lines.join("\n"),
    );
    flash("Sheet downloaded.");
  }

  return (
    <div className="eclipse-chip-row items-center gap-1.5 px-1">
      <Button type="button" size="sm" variant="ghost" className="h-9 gap-1.5 px-2" onClick={() => void copyLink()}>
        <Copy className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">Copy link</span>
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-9 gap-1.5 px-2" onClick={() => void shareLink()}>
        <Share2 className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">Share</span>
      </Button>
      <Button type="button" size="sm" variant="ghost" className="h-9 gap-1.5 px-2" onClick={exportSheet}>
        <Download className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">Export</span>
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-9 gap-1.5 px-2"
        onClick={() => window.print()}
      >
        <Printer className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">Print</span>
      </Button>
      {toast && (
        <span className="text-[11px] text-primary" role="status">
          {toast}
        </span>
      )}
    </div>
  );
}
