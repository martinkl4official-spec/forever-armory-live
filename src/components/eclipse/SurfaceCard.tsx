import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Eclipse panel with optional kicker/title — prefer for interactive sections only. */
export function SurfaceCard({
  kicker,
  title,
  children,
  className,
  footer,
}: {
  kicker?: string;
  title?: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <section className={cn("eclipse-panel space-y-2", className)}>
      {(kicker || title) && (
        <header>
          {kicker ? <p className="eclipse-kicker">{kicker}</p> : null}
          {title ? <h2 className="font-display text-lg text-foreground">{title}</h2> : null}
        </header>
      )}
      {children}
      {footer}
    </section>
  );
}
