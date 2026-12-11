import { fetchCharacter, getAccessToken } from "./blizzard.server";
import { findSampleCharacter } from "./sample-characters";
import type { LookupResult } from "./wow-types";

/** Shared Forever lookup used by the public armory and by hero onboarding. */
export async function resolveCharacterLookup(
  firstName: string,
  lastName: string,
  fresh = false,
): Promise<LookupResult> {
  const id = process.env["BLIZZARD_CLIENT_ID"];
  const secret = process.env["BLIZZARD_CLIENT_SECRET"];

  if (!id || !secret) {
    const character = findSampleCharacter(firstName, lastName);
    return character
      ? { status: "ok", source: "sample", character }
      : { status: "not_found", source: "sample" };
  }

  try {
    const token = await getAccessToken(id, secret);
    const character = await fetchCharacter(firstName, lastName, token, fresh);
    return character
      ? { status: "ok", source: "blizzard", character }
      : { status: "not_found", source: "blizzard" };
  } catch (e) {
    console.error("Character lookup failed", e);
    return {
      status: "error",
      message: "The armory is not answering right now. Try again in a moment.",
    };
  }
}
