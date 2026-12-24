import type { Character } from "./wow-types";

/** Prefer the current Blizzard media, even when only an avatar is available. */
export function withPreviousPortrait(
  character: Character,
  previous: Pick<Character, "renderUrl" | "avatarUrl"> | undefined,
): Character {
  if (
    character.renderUrl ||
    character.avatarUrl ||
    (!previous?.renderUrl && !previous?.avatarUrl)
  ) {
    return character;
  }
  return {
    ...character,
    renderUrl: previous.renderUrl,
    avatarUrl: previous.avatarUrl,
    usesPreviousPortrait: true,
  };
}
