import logo from "@/assets/journey-emblem.webp";
import { cn } from "@/lib/utils";

export function JourneyEmblem({ className }: { className?: string }) {
  return (
    <img
      src={logo}
      alt="WoW Forever"
      width={288}
      height={288}
      draggable={false}
      className={cn("logo-shadow h-auto object-contain", className)}
    />
  );
}
