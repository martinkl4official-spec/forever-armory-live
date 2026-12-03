import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";

import { characterFullName, type Character } from "@/lib/wow-types";
import { FactionBackdrop } from "./FactionBackdrop";

/**
 * Blizzard main-raw has large transparent margins. Overscale + pull down so
 * visual feet land on the wallpaper ground (not the empty PNG padding).
 */
const PORTRAIT_HEIGHT = "128%";
const PORTRAIT_BOTTOM = "-14%";

/** Official Blizzard Forever character render on a faction scene plate. */
export function CharacterPortrait({ character }: { character: Character }) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const src = character.renderUrl;
  const label = characterFullName(character);
  const isHorde = character.faction === "HORDE";

  useEffect(() => {
    setReady(false);
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="absolute inset-0 overflow-hidden">
        <FactionBackdrop faction={character.faction} />
        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-background/70 text-primary shadow-soft backdrop-blur">
            <UserRound className="size-7" aria-hidden />
          </div>
          <p className="text-sm font-medium text-foreground">Portrait unavailable</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Blizzard hasn&apos;t published a render for this hero yet (common below level 10 or
            before logout).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      role="img"
      aria-label={`${label} character portrait`}
    >
      <FactionBackdrop faction={character.faction} />

      {!ready && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="size-10 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        </div>
      )}

      {/* Hero — bottom-anchored so feet meet the ground contact shadow */}
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute left-1/2 z-10 max-w-none -translate-x-1/2"
        style={{
          bottom: PORTRAIT_BOTTOM,
          height: PORTRAIT_HEIGHT,
          width: "auto",
          opacity: ready ? 1 : 0,
          transformOrigin: "50% 100%",
          // Warm/cool grade + multi-layer grounded shadow for AAA integration
          filter: isHorde
            ? [
                "drop-shadow(0 22px 28px rgba(0,0,0,0.78))",
                "drop-shadow(0 4px 10px rgba(0,0,0,0.55))",
                "drop-shadow(-6px 0 14px rgba(255,110,40,0.18))",
                "drop-shadow(8px 0 16px rgba(255,160,60,0.12))",
                "contrast(1.06)",
                "saturate(1.1)",
                "brightness(1.03)",
              ].join(" ")
            : [
                "drop-shadow(0 22px 28px rgba(0,0,0,0.75))",
                "drop-shadow(0 4px 10px rgba(0,0,0,0.5))",
                "drop-shadow(-8px 0 16px rgba(120,210,200,0.16))",
                "drop-shadow(8px 0 14px rgba(255,190,110,0.14))",
                "contrast(1.05)",
                "saturate(1.06)",
                "brightness(1.04)",
              ].join(" "),
          transition: "opacity 280ms ease-out",
        }}
        onLoad={() => setReady(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
