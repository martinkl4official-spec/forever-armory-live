import allianceWallpaper from "@/assets/wallpapersC/Alliance.png";
import hordeWallpaper from "@/assets/wallpapersC/Horde.png";
import { cn } from "@/lib/utils";

type Faction = "ALLIANCE" | "HORDE" | "NEUTRAL";

/** Faction scene plates for the armory stage. */
export function factionWallpaper(faction: Faction): string {
  return faction === "HORDE" ? hordeWallpaper : allianceWallpaper;
}

/**
 * AAA-style environment plate: faction wallpaper, depth vignette,
 * ambient light washes, and a soft ground contact pool for the hero.
 */
export function FactionBackdrop({ faction, className }: { faction: Faction; className?: string }) {
  const isHorde = faction === "HORDE";
  const src = factionWallpaper(faction);

  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden
    >
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        className="absolute inset-0 size-full object-cover"
        style={{
          // Bias framing toward the foreground ground plane where the hero stands.
          objectPosition: isHorde ? "50% 62%" : "50% 68%",
          filter: "saturate(1.08) contrast(1.06) brightness(0.92)",
        }}
      />

      {/* Depth: keep mid/far scene readable but push focus to the figure */}
      <div
        className="absolute inset-0"
        style={{
          background: isHorde
            ? "radial-gradient(ellipse 70% 55% at 50% 42%, transparent 0%, rgba(12,6,4,0.28) 55%, rgba(8,4,2,0.72) 100%)"
            : "radial-gradient(ellipse 70% 55% at 50% 40%, transparent 0%, rgba(4,12,14,0.22) 55%, rgba(2,8,10,0.7) 100%)",
        }}
      />

      {/* Soft key light pool behind the hero (rim / separation) */}
      <div
        className="absolute inset-x-0 top-[18%] bottom-[22%]"
        style={{
          background: isHorde
            ? "radial-gradient(ellipse 42% 55% at 50% 48%, rgba(255,140,60,0.22) 0%, rgba(255,90,40,0.08) 42%, transparent 72%)"
            : "radial-gradient(ellipse 42% 55% at 50% 48%, rgba(180,230,220,0.18) 0%, rgba(255,200,120,0.1) 40%, transparent 72%)",
        }}
      />

      {/* Ground bounce light matching each biome */}
      <div
        className="absolute inset-x-0 bottom-0 h-[42%]"
        style={{
          background: isHorde
            ? "linear-gradient(to top, rgba(90,35,12,0.45) 0%, rgba(40,16,6,0.18) 40%, transparent 100%)"
            : "linear-gradient(to top, rgba(18,40,36,0.4) 0%, rgba(255,170,70,0.08) 35%, transparent 100%)",
        }}
      />

      {/* Top canopy / sky shade so UI chips stay readable */}
      <div
        className="absolute inset-x-0 top-0 h-[28%]"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 100%)",
        }}
      />

      {/* Contact shadow — feet land on the path / cracked earth */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
        style={{
          bottom: "7.5%",
          width: "58%",
          height: "7%",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.35) 42%, transparent 72%)",
          filter: "blur(4px)",
        }}
      />
    </div>
  );
}
