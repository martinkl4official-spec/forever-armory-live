import allianceWallpaper from "@/assets/wallpapersC/Alliance.webp";
import hordeWallpaper from "@/assets/wallpapersC/Horde.webp";
import { Atmosphere } from "@/components/wow/Atmosphere";
import { cn } from "@/lib/utils";

type Faction = "ALLIANCE" | "HORDE" | "NEUTRAL";

export function FactionBackdrop({
  faction,
  className,
  living = true,
}: {
  faction: Faction;
  className?: string;
  /** Soft fog / embers over the scene plate. */
  living?: boolean;
}) {
  const mood = faction === "HORDE" ? "horde" : faction === "ALLIANCE" ? "alliance" : "neutral";

  return (
    <div
      className={cn(
        "faction-scene pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
      aria-hidden
    >
      <img
        src={faction === "HORDE" ? hordeWallpaper : allianceWallpaper}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute inset-0 size-full object-cover object-[50%_62%] scale-[1.02]"
      />
      {living && <Atmosphere mood={mood} />}
    </div>
  );
}
