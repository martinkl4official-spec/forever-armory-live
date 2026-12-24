import type { Character } from "./wow-types";

export interface Profile {
  id: string;
  username: string;
  /** Raw 12-char Player ID (no dashes). Use `formatPlayerId` for display. */
  playerId: string;
  onboardingDone: boolean;
  createdAt: string;
}

export interface Hero {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  race: string | null;
  gender?: "male" | "female" | null;
  className: string | null;
  spec: string | null;
  faction: Character["faction"] | null;
  level: number | null;
  itemLevel: number | null;
  realm: string | null;
  renderUrl: string | null;
  avatarUrl: string | null;
  isPrimary: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
}

export type FriendshipStatus = "pending" | "accepted" | "declined";

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: string;
  respondedAt: string | null;
}

export type PlayInviteStatus = "sent" | "ready" | "maybe_later";

export interface PlayInvite {
  id: string;
  fromUser: string;
  toUser: string;
  status: PlayInviteStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface AuthUser {
  id: string;
  email: string | null;
}

/** Everything route guards need to decide where a visitor belongs. */
export interface JourneyState {
  /** False when SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY are missing on the server. */
  configured: boolean;
  welcomeSeen: boolean;
  user: AuthUser | null;
  profile: Profile | null;
  heroCount: number;
  /** True when auth or roster storage could not be read. Not the same as signed out or an empty roster. */
  unavailable?: boolean;
}
