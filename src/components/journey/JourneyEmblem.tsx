import logo from "@/assets/Gold W Emblem with Teal Circle.png";
import { cn } from "@/lib/utils";

export function JourneyEmblem({ className }: { className?: string }) {
  return (
    <img
      src={logo}
      alt="WoW Forever"
      width={256}
      height={256}
      draggable={false}
      className={cn("logo-shadow h-auto object-contain", className)}
    />
  );
}
