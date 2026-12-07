import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SectionHeader({
  kicker,
  title,
  subtitle,
  action,
  className,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {kicker ? <p className="eclipse-kicker">{kicker}</p> : null}
        <h1 className="eclipse-title">{title}</h1>
        {subtitle ? <p className="eclipse-sub">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0 pt-1">{action}</div> : null}
    </header>
  );
}
