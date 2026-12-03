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
      <div className="portrait-rim" />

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
        className="portrait-reveal pointer-events-none absolute left-1/2 z-10 max-w-none -translate-x-1/2"
        data-ready={ready ? "1" : "0"}
        style={{
          bottom: PORTRAIT_BOTTOM,
          height: PORTRAIT_HEIGHT,
          width: "auto",
          filter: [
            "drop-shadow(0 18px 22px rgb(0 0 0 / 0.72))",
            "drop-shadow(0 4px 10px rgb(0 0 0 / 0.45))",
          ].join(" "),
        }}
        onLoad={() => setReady(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
