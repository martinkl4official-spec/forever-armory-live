import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCookies, setCookie } from "@tanstack/react-start/server";

import type { AuthUser } from "./journey-types";

interface SupabaseEnv {
  url: string;
  key: string;
}

function readSupabaseEnv(): SupabaseEnv | null {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"];
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured(): boolean {
  return readSupabaseEnv() !== null;
}

/**
 * Per-request client bound to the visitor's auth cookies. Server-only: keys never
 * reach the browser, and every query runs as the signed-in user under RLS.
 */
export function getSupabaseServerClient(): SupabaseClient {
  const env = readSupabaseEnv();
  if (!env)
    throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");

  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return Object.entries(getCookies()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          setCookie(name, value, options);
        }
      },
    },
  });
}

/** Verified identity from the session JWT (never trust getSession() on the server). */
export async function getAuthUser(supabase: SupabaseClient): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const email = typeof data.claims["email"] === "string" ? data.claims["email"] : null;
  return { id: data.claims.sub, email };
}
