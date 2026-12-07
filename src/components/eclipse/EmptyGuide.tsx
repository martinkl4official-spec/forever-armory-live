import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function EmptyGuide({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("eclipse-empty flex flex-col items-center gap-3", className)}>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-sm text-xs text-muted-foreground">{body}</p>
      {action}
    </div>
  );
}
