import { useState } from "react";
import { UserRound } from "lucide-react";
import { characterFullName, type Character } from "@/lib/wow-types";
import { FactionBackdrop } from "./FactionBackdrop";

/** Use the official full-body render first and the official avatar as a fallback. */
export function CharacterPortrait({
  character,
  imageVersion,
}: {
  character: Character;
  imageVersion?: number;
}) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [loadedUrl, setLoadedUrl] = useState("");
  const candidates = [character.renderUrl, character.avatarUrl].map((url) => {
    if (!url || !imageVersion) return url;
    const refreshed = new URL(url, "https://render.worldofwarcraft.com");
    if (refreshed.origin !== "https://render.worldofwarcraft.com") return url;
    refreshed.searchParams.set("armoryRefresh", String(imageVersion));
    return refreshed.href;
  });
  const src = candidates.find((url) => url && !failedUrls.includes(url));
  const isAvatar = src === candidates[1] && src !== candidates[0];
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      role="img"
      aria-label={`${characterFullName(character)} character portrait`}
    >
      <FactionBackdrop faction={character.faction} living={false} />
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="armory-official-portrait"
          style={{
            position: "absolute",
            left: "50%",
            top: isAvatar ? "50%" : "-15%",
            height: isAvatar ? "7rem" : "125%",
            width: "auto",
            maxWidth: "none",
            transform: isAvatar ? "translate(-50%, -50%)" : "translateX(-50%)",
            borderRadius: isAvatar ? "50%" : undefined,
            opacity: loadedUrl === src ? 1 : 0,
          }}
          onLoad={() => setLoadedUrl(src)}
          onError={() => setFailedUrls((urls) => [...urls, src])}
        />
      ) : (
        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 text-sm text-white">
          <UserRound size={22} aria-hidden />
          Portrait unavailable
        </div>
      )}
    </div>
  );
}
