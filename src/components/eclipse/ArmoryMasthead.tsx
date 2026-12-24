import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ArmoryMasthead({
  title,
  icon: Icon,
  scene,
  className,
  children,
}: {
  title: string;
  icon: LucideIcon;
  scene: "archive" | "hearth" | "armory";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn("armory-masthead", className)} data-scene={scene}>
      <div className="armory-masthead-title">
        <span className="armory-masthead-icon" aria-hidden="true">
          <Icon />
        </span>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}
