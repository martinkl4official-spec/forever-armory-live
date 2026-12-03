import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";

import {
  authErrorMessage,
  firstIssue,
  signInSchema,
  signUpSchema,
  type AuthResult,
  type SignInInput,
  type SignUpInput,
} from "./auth-schemas";
import { WELCOME_COOKIE } from "./journey-gate";
import type { JourneyState, Profile } from "./journey-types";
import { getAuthUser, getSupabaseServerClient, isSupabaseConfigured } from "./supabase.server";

interface ProfileRow {
  id: string;
  username: string;
  player_id: string;
  onboarding_done: boolean;
  created_at: string;
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    playerId: row.player_id,
    onboardingDone: row.onboarding_done,
    createdAt: row.created_at,
  };
}

const JOURNEY_STATE_TIMEOUT_MS = 4_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Session + onboarding snapshot used by every route guard. */
export const getJourneyState = createServerFn({ method: "GET" }).handler(
  async (): Promise<JourneyState> => {
    const welcomeSeen = getCookie(WELCOME_COOKIE) === "1";
    const empty: JourneyState = {
      configured: false,
      welcomeSeen,
      user: null,
      profile: null,
      heroCount: 0,
    };

    if (!isSupabaseConfigured()) return empty;

    try {
      const supabase = getSupabaseServerClient();
      const user = await withTimeout(getAuthUser(supabase), JOURNEY_STATE_TIMEOUT_MS, "Auth check");
      if (!user) return { ...empty, configured: true };

      const [profileRes, heroesRes] = await withTimeout(
        Promise.all([
          supabase
            .from("profiles")
            .select("id, username, player_id, onboarding_done, created_at")
            .eq("id", user.id)
            .maybeSingle<ProfileRow>(),
          supabase.from("heroes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        ]),
        JOURNEY_STATE_TIMEOUT_MS,
        "Journey profile load",
      );

      if (profileRes.error) console.error("Profile load failed", profileRes.error);
      if (heroesRes.error) console.error("Hero count failed", heroesRes.error);

      return {
        configured: true,
        welcomeSeen,
        user,
        profile: profileRes.data ? toProfile(profileRes.data) : null,
        heroCount: heroesRes.count ?? 0,
      };
    } catch (error) {
      // Paused/unreachable Supabase must not leave `/` spinning forever.
      console.error("Journey state unavailable", error);
      return { ...empty, configured: true };
    }
  },
);

export const markWelcomeSeen = createServerFn({ method: "POST" }).handler(async () => {
  setCookie(WELCOME_COOKIE, "1", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
  });
  return { ok: true as const };
});

const NOT_CONFIGURED: AuthResult = {
  ok: false,
  message: "Accounts are not available right now. Please try again later.",
};

export const signUp = createServerFn({ method: "POST" })
  .validator((input: SignUpInput) => input)
  .handler(async ({ data }): Promise<AuthResult> => {
    const parsed = signUpSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
    if (!isSupabaseConfigured()) return NOT_CONFIGURED;

    const { email, password, username } = parsed.data;
    const { data: result, error } = await getSupabaseServerClient().auth.signUp({
      email,
      password,
      // Display name only; the DB trigger copies it into profiles and never uses it for authorization.
      options: { data: { username } },
    });

    if (error) {
      if (!error.code) console.error("Sign up failed", error);
      return { ok: false, message: authErrorMessage(error.code) };
    }
    return result.session ? { ok: true } : { ok: true, needsConfirmation: true };
  });

export const signIn = createServerFn({ method: "POST" })
  .validator((input: SignInInput) => input)
  .handler(async ({ data }): Promise<AuthResult> => {
    const parsed = signInSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
    if (!isSupabaseConfigured()) return NOT_CONFIGURED;

    const { error } = await getSupabaseServerClient().auth.signInWithPassword(parsed.data);
    if (error) {
      if (!error.code) console.error("Sign in failed", error);
      return { ok: false, message: authErrorMessage(error.code) };
    }
    return { ok: true };
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  // Clear the welcome cookie so Sign out returns to the Start Journey screen.
  setCookie(WELCOME_COOKIE, "", {
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
  });

  if (isSupabaseConfigured()) {
    const { error } = await getSupabaseServerClient().auth.signOut();
    if (error) console.error("Sign out failed", error);
  }
  return { ok: true as const };
});
