import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { FriendshipStatus, Hero, PlayInvite, PlayInviteStatus } from "./journey-types";
import { normalizePlayerId } from "./player-id";
import { getAuthUser, getSupabaseServerClient, isSupabaseConfigured } from "./supabase.server";

interface ProfileRow {
  id: string;
  username: string;
  player_id: string;
  onboarding_done: boolean;
  created_at: string;
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  responded_at: string | null;
}

interface InviteRow {
  id: string;
  from_user: string;
  to_user: string;
  status: PlayInviteStatus;
  created_at: string;
  responded_at: string | null;
}

interface HeroSummaryRow {
  user_id: string;
  first_name: string;
  last_name: string;
  class_name: string | null;
  level: number | null;
  faction: Hero["faction"];
  is_primary: boolean;
  avatar_url: string | null;
  render_url: string | null;
}

export interface PublicProfile {
  id: string;
  username: string;
  playerId: string;
  onboardingDone: boolean;
  createdAt: string;
}

export interface FriendHeroSummary {
  firstName: string;
  lastName: string;
  className: string | null;
  level: number | null;
  faction: Hero["faction"];
  isPrimary: boolean;
  avatarUrl: string | null;
}

export interface FriendCard {
  friendshipId: string;
  profile: PublicProfile;
  heroes: FriendHeroSummary[];
  /** Latest invite involving this friend (either direction), if any. */
  invite: PlayInvite | null;
}

export interface FriendRequestCard {
  friendshipId: string;
  direction: "incoming" | "outgoing";
  profile: PublicProfile;
  createdAt: string;
}

export interface SocialSnapshot {
  friends: FriendCard[];
  requests: FriendRequestCard[];
  incomingInvites: Array<{ invite: PlayInvite; from: PublicProfile }>;
}

export type SocialResult = { ok: true } | { ok: false; message: string };

function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    id: row.id,
    username: row.username,
    playerId: row.player_id,
    onboardingDone: row.onboarding_done,
    createdAt: row.created_at,
  };
}

function toInvite(row: InviteRow): PlayInvite {
  return {
    id: row.id,
    fromUser: row.from_user,
    toUser: row.to_user,
    status: row.status,
    createdAt: row.created_at,
    respondedAt: row.responded_at,
  };
}

const NOT_CONFIGURED: SocialResult = {
  ok: false,
  message: "Accounts are not available right now.",
};

async function requireUser() {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED } as const;
  const supabase = getSupabaseServerClient();
  const user = await getAuthUser(supabase);
  if (!user) return { error: { ok: false as const, message: "Sign in to use Social." } };
  return { supabase, user };
}

/** Friends, pending requests, and open Let's Play invites for the signed-in player. */
export const getSocialSnapshot = createServerFn({ method: "GET" }).handler(
  async (): Promise<SocialSnapshot> => {
    const empty: SocialSnapshot = { friends: [], requests: [], incomingInvites: [] };
    if (!isSupabaseConfigured()) return empty;

    const supabase = getSupabaseServerClient();
    const user = await getAuthUser(supabase);
    if (!user) return empty;

    const [friendshipsRes, invitesRes] = await Promise.all([
      supabase
        .from("friendships")
        .select("id, requester_id, addressee_id, status, created_at, responded_at")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .in("status", ["accepted", "pending"])
        .returns<FriendshipRow[]>(),
      supabase
        .from("play_invites")
        .select("id, from_user, to_user, status, created_at, responded_at")
        .or(`from_user.eq.${user.id},to_user.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .returns<InviteRow[]>(),
    ]);

    if (friendshipsRes.error || invitesRes.error) {
      console.error("Social snapshot load failed", friendshipsRes.error ?? invitesRes.error);
      throw new Error("Could not load the warband.");
    }

    const friendships = friendshipsRes.data ?? [];
    const invites = invitesRes.data ?? [];
    const otherIds = new Set<string>();
    const acceptedIds = new Set<string>();
    for (const row of friendships) {
      const otherId = row.requester_id === user.id ? row.addressee_id : row.requester_id;
      otherIds.add(otherId);
      if (row.status === "accepted") acceptedIds.add(otherId);
    }
    const inviteByFriend = new Map<string, InviteRow>();
    for (const row of invites) {
      const otherId = row.from_user === user.id ? row.to_user : row.from_user;
      if (!acceptedIds.has(otherId)) continue;
      const previous = inviteByFriend.get(otherId);
      if (!previous || (row.status === "sent" && previous.status !== "sent")) {
        inviteByFriend.set(otherId, row);
      }
    }

    const idList = [...otherIds];
    const profilesById = new Map<string, PublicProfile>();
    const heroesByUser = new Map<string, FriendHeroSummary[]>();

    if (idList.length > 0) {
      const [profilesRes, heroesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, username, player_id, onboarding_done, created_at")
          .in("id", idList)
          .returns<ProfileRow[]>(),
        acceptedIds.size
          ? supabase
              .from("heroes")
              .select(
                "user_id, first_name, last_name, class_name, level, faction, is_primary, avatar_url, render_url",
              )
              .in("user_id", [...acceptedIds])
              .order("is_primary", { ascending: false })
              .returns<HeroSummaryRow[]>()
          : { data: [], error: null },
      ]);

      if (profilesRes.error || heroesRes.error) {
        console.error("Warband profiles load failed", profilesRes.error ?? heroesRes.error);
        throw new Error("Could not load warband profiles.");
      }

      for (const row of profilesRes.data ?? []) {
        profilesById.set(row.id, toPublicProfile(row));
      }
      for (const row of heroesRes.data ?? []) {
        const list = heroesByUser.get(row.user_id) ?? [];
        list.push({
          firstName: row.first_name,
          lastName: row.last_name,
          className: row.class_name,
          level: row.level,
          faction: row.faction,
          isPrimary: row.is_primary,
          avatarUrl: row.avatar_url ?? row.render_url,
        });
        heroesByUser.set(row.user_id, list);
      }
    }

    const friends: FriendCard[] = [];
    const requests: FriendRequestCard[] = [];

    for (const row of friendships) {
      const otherId = row.requester_id === user.id ? row.addressee_id : row.requester_id;
      const profile = profilesById.get(otherId);
      if (!profile) continue;

      if (row.status === "accepted") {
        const invite = inviteByFriend.get(otherId);
        friends.push({
          friendshipId: row.id,
          profile,
          heroes: heroesByUser.get(otherId) ?? [],
          invite: invite ? toInvite(invite) : null,
        });
      } else if (row.status === "pending") {
        requests.push({
          friendshipId: row.id,
          direction: row.addressee_id === user.id ? "incoming" : "outgoing",
          profile,
          createdAt: row.created_at,
        });
      }
    }

    friends.sort((a, b) => a.profile.username.localeCompare(b.profile.username));
    requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const incomingInvites = [...inviteByFriend.values()]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .filter((inv) => inv.to_user === user.id && inv.status === "sent")
      .flatMap((inv) => {
        const from = profilesById.get(inv.from_user);
        return from ? [{ invite: toInvite(inv), from }] : [];
      });

    return { friends, requests, incomingInvites };
  },
);

const playerIdInputSchema = z.object({
  playerId: z.string().min(1, "Enter a Player ID."),
});

/** Send a friend request by formatted or raw 12-char Player ID. */
export const sendFriendRequest = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof playerIdInputSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = playerIdInputSchema.safeParse(data);
    if (!parsed.success)
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid Player ID." };

    const rawId = normalizePlayerId(parsed.data.playerId);
    if (!rawId) {
      return { ok: false, message: "Enter a Player ID like ABCD-EFGH-JK23." };
    }

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    const { data: target, error: findError } = await supabase
      .from("profiles")
      .select("id, username, player_id, onboarding_done, created_at")
      .eq("player_id", rawId)
      .maybeSingle<ProfileRow>();

    if (findError) {
      console.error("Player ID lookup failed", findError);
      return { ok: false, message: "Could not search for that Player ID." };
    }
    if (!target) return { ok: false, message: "No adventurer carries that Player ID." };
    if (target.id === user.id) return { ok: false, message: "You cannot friend yourself." };

    const { data: existing, error: existingError } = await supabase
      .from("friendships")
      .select("id, requester_id, addressee_id, status, created_at, responded_at")
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${target.id}),and(requester_id.eq.${target.id},addressee_id.eq.${user.id})`,
      )
      .maybeSingle<FriendshipRow>();

    if (existingError) {
      console.error("Existing friendship check failed", existingError);
      return { ok: false, message: "Could not send that request." };
    }

    if (existing) {
      if (existing.status === "accepted") {
        return { ok: false, message: `${target.username} is already on your friends list.` };
      }
      if (existing.status === "pending") {
        if (existing.requester_id === user.id) {
          return { ok: false, message: "Friend request already sent." };
        }
        return {
          ok: false,
          message: `${target.username} already asked to be your friend. Accept their request instead.`,
        };
      }
      // Declined earlier — clear so a fresh request can be forged.
      const { error: clearError } = await supabase
        .from("friendships")
        .delete()
        .eq("id", existing.id);
      if (clearError) {
        console.error("Clear declined friendship failed", clearError);
        return { ok: false, message: "Could not renew that request." };
      }
    }

    const { error: insertError } = await supabase.from("friendships").insert({
      requester_id: user.id,
      addressee_id: target.id,
      status: "pending",
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return { ok: false, message: "Friend request already exists." };
      }
      console.error("Friend request insert failed", insertError);
      return { ok: false, message: "Could not send that request." };
    }

    return { ok: true };
  });

const respondFriendSchema = z.object({
  friendshipId: z.string().uuid(),
  accept: z.boolean(),
});

export const respondToFriendRequest = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof respondFriendSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = respondFriendSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid request." };

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    const { data: row, error: loadError } = await supabase
      .from("friendships")
      .select("id, requester_id, addressee_id, status")
      .eq("id", parsed.data.friendshipId)
      .maybeSingle<Pick<FriendshipRow, "id" | "requester_id" | "addressee_id" | "status">>();

    if (loadError || !row) {
      if (loadError) console.error("Friend request load failed", loadError);
      return { ok: false, message: "That request was not found." };
    }
    if (row.addressee_id !== user.id)
      return { ok: false, message: "Only the invited player can respond." };
    if (row.status !== "pending")
      return { ok: false, message: "That request was already answered." };

    const { data: updated, error: updateError } = await supabase
      .from("friendships")
      .update({
        status: parsed.data.accept ? "accepted" : "declined",
        responded_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("addressee_id", user.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("Friend respond failed", updateError);
      return { ok: false, message: "Could not update that request." };
    }
    if (!updated) return { ok: false, message: "That request changed. Refresh your warband." };
    return { ok: true };
  });

const friendshipIdSchema = z.object({
  friendshipId: z.string().uuid(),
});

/** Cancel an outgoing pending request, or unfriend an accepted pair. */
export const removeFriendship = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof friendshipIdSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = friendshipIdSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid friendship." };

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", parsed.data.friendshipId)
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error) {
      console.error("Remove friendship failed", error);
      return { ok: false, message: "Could not update that friendship." };
    }
    return { ok: true };
  });

const playToSchema = z.object({
  toUserId: z.string().uuid(),
});

export const sendPlayInvite = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof playToSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = playToSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid friend." };

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    if (parsed.data.toUserId === user.id) {
      return { ok: false, message: "You cannot invite yourself." };
    }

    const { data: openInvites, error: inviteCheckError } = await supabase
      .from("play_invites")
      .select("id")
      .or(
        `and(from_user.eq.${user.id},to_user.eq.${parsed.data.toUserId}),and(from_user.eq.${parsed.data.toUserId},to_user.eq.${user.id})`,
      )
      .eq("status", "sent")
      .limit(1);

    if (inviteCheckError) {
      console.error("Play invite lookup failed", inviteCheckError);
      return { ok: false, message: "Could not check current invites. Try again." };
    }
    if (openInvites?.length) {
      return { ok: false, message: "There’s already an open play invite with this friend." };
    }

    const { error } = await supabase.from("play_invites").insert({
      from_user: user.id,
      to_user: parsed.data.toUserId,
      status: "sent",
    });

    if (error) {
      if (error.code === "23505") {
        return { ok: false, message: "There’s already an open play invite with this friend." };
      }
      // RLS blocks non-friends with a policy violation.
      console.error("Play invite insert failed", error);
      return {
        ok: false,
        message: "Could not send Let's Play. You must be accepted friends first.",
      };
    }
    return { ok: true };
  });

const respondInviteSchema = z.object({
  inviteId: z.string().uuid(),
  ready: z.boolean(),
});

export const respondToPlayInvite = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof respondInviteSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = respondInviteSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid invite." };

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    const { data: row, error: loadError } = await supabase
      .from("play_invites")
      .select("id, to_user, status")
      .eq("id", parsed.data.inviteId)
      .maybeSingle<{ id: string; to_user: string; status: PlayInviteStatus }>();

    if (loadError || !row) {
      if (loadError) console.error("Invite load failed", loadError);
      return { ok: false, message: "That invite was not found." };
    }
    if (row.to_user !== user.id)
      return { ok: false, message: "Only the invited player can respond." };
    if (row.status !== "sent") return { ok: false, message: "That invite was already answered." };

    const { data: updated, error } = await supabase
      .from("play_invites")
      .update({
        status: parsed.data.ready ? "ready" : "maybe_later",
        responded_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("to_user", user.id)
      .eq("status", "sent")
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Invite respond failed", error);
      return { ok: false, message: "Could not update that invite." };
    }
    if (!updated) return { ok: false, message: "That invite changed. Refresh your warband." };
    return { ok: true };
  });

const inviteIdSchema = z.object({
  inviteId: z.string().uuid(),
});

/** Sender cancels a still-open Let's Play invite. */
export const cancelPlayInvite = createServerFn({ method: "POST" })
  .validator((input: z.infer<typeof inviteIdSchema>) => input)
  .handler(async ({ data }): Promise<SocialResult> => {
    const parsed = inviteIdSchema.safeParse(data);
    if (!parsed.success) return { ok: false, message: "Invalid invite." };

    const auth = await requireUser();
    if ("error" in auth) return auth.error;
    const { supabase, user } = auth;

    const { data: cancelled, error } = await supabase
      .from("play_invites")
      .delete()
      .eq("id", parsed.data.inviteId)
      .eq("from_user", user.id)
      .eq("status", "sent")
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Cancel invite failed", error);
      return { ok: false, message: "Could not cancel that invite." };
    }
    if (!cancelled) return { ok: false, message: "That invite changed. Refresh your warband." };
    return { ok: true };
  });
