import { useEffect } from "react";

import { ensureWowheadPower, refreshWowheadLinks } from "@/lib/intelligence/wowhead";
import { wowheadForeverItemUrl } from "@/lib/intelligence/types";
import { cn } from "@/lib/utils";

/** Official Wowhead Forever deep link + Power.js tooltip hook. */
export function WowheadItemLink({
  itemId,
  name,
  className,
}: {
  itemId: number;
  name?: string;
  className?: string;
}) {
  useEffect(() => {
    ensureWowheadPower();
    const t = window.setTimeout(() => refreshWowheadLinks(), 50);
    return () => window.clearTimeout(t);
  }, [itemId]);

  const href = wowheadForeverItemUrl(itemId);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      data-wowhead={`item=${itemId}&domain=forever`}
      className={cn("text-gold underline-offset-2 hover:underline", className)}
    >
      {name ?? `Wowhead #${itemId}`}
    </a>
  );
}
