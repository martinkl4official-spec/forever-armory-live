import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Copies a plain-text share summary — never includes private notes unless provided. */
export function ShareBuildCard({
  name,
  classSlug,
  pointsSpent,
  distribution,
  shareToken,
}: {
  name: string;
  classSlug: string;
  pointsSpent: number;
  distribution?: string | null;
  shareToken?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const summary = [
    `Forever Armory build: ${name}`,
    `Class: ${classSlug}`,
    `Points: ${pointsSpent}${distribution ? ` (${distribution})` : ""}`,
    shareToken ? `Share token: ${shareToken}` : "Not shared yet — enable sharing in Build Library.",
  ].join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="eclipse-panel space-y-3">
      <p className="eclipse-kicker">Share card</p>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-border/50 bg-background/50 p-3 text-xs text-foreground">
        {summary}
      </pre>
      <Button type="button" size="sm" variant="secondary" onClick={() => void copy()}>
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {copied ? "Copied" : "Copy summary"}
      </Button>
    </div>
  );
}
