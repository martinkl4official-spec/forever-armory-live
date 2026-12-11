import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { resolveCharacterLookup } from "./character-lookup.server";
import { fetchRealms, getAccessToken } from "./blizzard.server";
import { SAMPLE_REALMS } from "./sample-characters";
import type { LookupResult, Realm } from "./wow-types";

const namePart = z
  .string()
  .trim()
  .regex(/^\p{L}{2,12}$/u, "Each name is 2–12 letters");

const lookupSchema = z.object({
  firstName: namePart,
  lastName: namePart,
  fresh: z.boolean().optional(),
});

export const getArmoryStatus = createServerFn({ method: "GET" }).handler(async () => {
  const connected = !!process.env["BLIZZARD_CLIENT_ID"] && !!process.env["BLIZZARD_CLIENT_SECRET"];
  return { connected };
});

export const getRealms = createServerFn({ method: "GET" }).handler(async (): Promise<Realm[]> => {
  const id = process.env["BLIZZARD_CLIENT_ID"];
  const secret = process.env["BLIZZARD_CLIENT_SECRET"];
  if (!id || !secret) return SAMPLE_REALMS;
  try {
    const realms = await fetchRealms(await getAccessToken(id, secret));
    return realms.length ? realms : SAMPLE_REALMS;
  } catch (e) {
    console.error("Realm list failed", e);
    return [];
  }
});

export const lookupCharacter = createServerFn({ method: "GET" })
  .validator((input) => lookupSchema.parse(input))
  .handler(async ({ data }): Promise<LookupResult> => {
    setResponseHeader("Cache-Control", "private, no-store");
    return resolveCharacterLookup(data.firstName, data.lastName, data.fresh);
  });
