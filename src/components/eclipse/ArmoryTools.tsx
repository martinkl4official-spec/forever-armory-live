import { Copy, Download, Ellipsis, Printer, Share2 } from "lucide-react";

import { CopyToast, useCopyToast } from "@/components/eclipse/CopyToast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
  source: "blizzard" | "sample";
};

export function ArmoryTools({
  firstName,
  lastName,
  className,
  level,
  itemLevel,
  realm,
  source,
}: ArmoryToolsProps) {
  const toast = useCopyToast();

  async function copyLink() {
    const url = characterLookupUrl(firstName, lastName);
    const ok = await copyText(url);
    toast.flash(ok ? "Lookup link copied." : "Could not copy link.");
  }

  async function shareLink() {
    const url = characterLookupUrl(firstName, lastName);
    const title = `${firstName} ${lastName} — Forever Armory`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        toast.flash("Shared.");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    const ok = await copyText(url);
    toast.flash(ok ? "Lookup link copied." : "Share unavailable.");
  }

  function exportSheet() {
    const lines = [
      `# ${firstName} ${lastName}`.trim(),
      `Realm: ${realm ?? "Forever"}`,
      `Class: ${className ?? "—"}`,
      `Level: ${level ?? "—"}`,
      `Item level: ${itemLevel ?? "—"}`,
      `Lookup: ${characterLookupUrl(firstName, lastName)}`,
      "",
      source === "blizzard" ? "Source: Blizzard Forever EU." : "Source: sample character.",
    ];
    const slug = `${firstName}-${lastName || "hero"}`
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    downloadTextFile(`${slug}-armory.txt`, lines.join("\n"));
    toast.flash("Sheet downloaded.");
  }

  return (
    <div className="armory-tools" data-print-hide>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="armory-action" aria-label="Character actions">
            <Ellipsis size={20} aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="armory-menu">
          <DropdownMenuItem onSelect={() => void copyLink()}><Copy />Copy lookup link</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void shareLink()}><Share2 />Share character</DropdownMenuItem>
          <DropdownMenuItem onSelect={exportSheet}><Download />Export character</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => window.print()}><Printer />Print armory</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CopyToast message={toast.message} />
    </div>
  );
}
