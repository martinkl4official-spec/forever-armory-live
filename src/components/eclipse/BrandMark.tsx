import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { cn } from "@/lib/utils";

export function BrandMark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 text-center", className)}>
      <JourneyEmblem className={compact ? "w-14" : "w-24 sm:w-28"} />
      <p className="eclipse-brand-tag">Project Azeroth · Eclipse</p>
      {!compact && (
        <h1 className="eclipse-brand-name">Forever Armory</h1>
      )}
    </div>
  );
}
