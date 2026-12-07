import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function MetaRow({
  label,
  children,
  className,
  as = "li",
}: {
  label: string;
  children: ReactNode;
  className?: string;
  as?: "li" | "div";
}) {
  const Comp = as;
  return (
    <Comp className={cn("eclipse-list-item text-sm", className)}>
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto text-foreground">{children}</span>
    </Comp>
  );
}
