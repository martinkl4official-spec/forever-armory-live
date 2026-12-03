import heroImage from "@/assets/hero-landscape.webp";
import { Atmosphere } from "@/components/wow/Atmosphere";
import { cn } from "@/lib/utils";

export function JourneyBackdrop({
  dim = false,
  contained = false,
  className,
}: {
  dim?: boolean;
  contained?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "journey-scene pointer-events-none inset-0 overflow-hidden",
        contained ? "absolute" : "fixed",
        className,
      )}
      data-dim={dim || undefined}
      aria-hidden
    >
      <img
        src={heroImage}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute inset-0 size-full scale-[1.03] object-cover object-[77%_center] md:object-right"
      />
      <Atmosphere mood="journey" />
    </div>
  );
}
