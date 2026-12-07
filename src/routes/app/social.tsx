import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock3, Loader2, Swords, UserPlus, UserRound, Users, X } from "lucide-react";

import { AppShell } from "@/components/eclipse/AppShell";
import { CopyPlayerId } from "@/components/eclipse/CopyPlayerId";
import { PresenceStrip } from "@/components/eclipse/PresenceStrip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ECLIPSE_EMPTY } from "@/lib/eclipse-copy";
import { guardJourney } from "@/lib/journey-guard";
import { formatPlayerId } from "@/lib/player-id";
import {
  cancelPlayInvite,
  getSocialSnapshot,
  removeFriendship,
  respondToFriendRequest,
  respondToPlayInvite,
  sendFriendRequest,
  sendPlayInvite,
  type FriendCard,
  type FriendRequestCard,
} from "@/lib/social.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/social")({
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Social — Forever Armory Eclipse" }] }),
  component: SocialPage,
});

function SocialPage() {
  const { journey } = Route.useRouteContext();
  const queryClient = useQueryClient();

  const loadSocial = useServerFn(getSocialSnapshot);
  const runSendFriend = useServerFn(sendFriendRequest);
  const runRespondFriend = useServerFn(respondToFriendRequest);
  const runRemoveFriendship = useServerFn(removeFriendship);
  const runSendInvite = useServerFn(sendPlayInvite);
  const runRespondInvite = useServerFn(respondToPlayInvite);
  const runCancelInvite = useServerFn(cancelPlayInvite);

  const [playerIdInput, setPlayerIdInput] = useState("");
  const [friendFilter, setFriendFilter] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const social = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 1000 * 15,
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["social-snapshot"] });
  }

  async function runAction(
    key: string,
    action: () => Promise<{ ok: boolean; message?: string }>,
    okMsg?: string,
  ): Promise<boolean> {
    setBusyKey(key);
    setError(null);
    setMessage(null);
    try {
      const result = await action();
      if (!result.ok) {
        setError(result.message ?? "Something went wrong.");
        return false;
      }
      if (okMsg) setMessage(okMsg);
      await refresh();
      return true;
    } catch (err) {
      console.error("Social action failed", err);
      setError("Something went wrong. Please try again.");
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  async function onAddFriend(e: FormEvent) {
    e.preventDefault();
    const ok = await runAction(
      "add-friend",
      () => runSendFriend({ data: { playerId: playerIdInput } }),
      "Friend request sent.",
    );
    if (ok) setPlayerIdInput("");
  }

  const snapshot = social.data;
  const incoming = snapshot?.requests.filter((r) => r.direction === "incoming") ?? [];
  const outgoing = snapshot?.requests.filter((r) => r.direction === "outgoing") ?? [];
  const friends = snapshot?.friends ?? [];
  const friendQ = friendFilter.trim().toLowerCase();
  const visibleFriends = friendQ
    ? friends.filter((f) => {
        const blob = `${f.profile.username} ${f.profile.playerId}`.toLowerCase();
        return blob.includes(friendQ);
      })
    : friends;
  const incomingInvites = snapshot?.incomingInvites ?? [];

  const socialBadge = incoming.length + incomingInvites.length;
  const alerts = [
    ...incoming.map((r) => ({
      id: `req-${r.friendshipId}`,
      title: "Friend request",
      detail: `From ${r.profile.username}`,
      href: "/app/social",
    })),
    ...incomingInvites.map(({ invite, from }) => ({
      id: `inv-${invite.id}`,
      title: "Let’s Play invite",
      detail: `From ${from.username}`,
      href: "/app/social",
    })),
  ];

  return (
    <AppShell
      profile={journey.profile}
      active="social"
      socialBadge={socialBadge}
      alerts={alerts}
    >
      <div className="animate-fade-up flex flex-col gap-5 pb-2 sm:gap-6">
          <header>
            <p className="eclipse-kicker">Warband</p>
            <h1 className="eclipse-title">Social</h1>
            <p className="eclipse-sub">
              Find friends by Player ID and send a Let&apos;s Play.
            </p>
            <PresenceStrip
              className="mt-3"
              items={[
                { id: "friends", label: `${friends.length} in warband`, tone: "good" },
                {
                  id: "requests",
                  label: `${incoming.length} requests`,
                  tone: incoming.length > 0 ? "hot" : "neutral",
                },
                {
                  id: "invites",
                  label: `${incomingInvites.length} invites`,
                  tone: incomingInvites.length > 0 ? "hot" : "neutral",
                },
                { id: "out", label: `${outgoing.length} outgoing` },
              ]}
            />
          </header>

          <section className="eclipse-panel">
            <p className="eclipse-kicker">Party Intelligence</p>
            <h2 className="mt-1 font-display text-lg text-foreground">Coming online</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {ECLIPSE_EMPTY.partyIntel}
            </p>
            <div className="eclipse-chip-row mt-3">
              <span className="eclipse-chip">{friends.length} friends</span>
              <span className="eclipse-chip">{socialBadge} alerts</span>
              <span className="eclipse-chip">{outgoing.length} outgoing</span>
            </div>
          </section>

          <form
            onSubmit={onAddFriend}
            className="eclipse-panel flex flex-col gap-3"
          >
            <label htmlFor="social-player-id" className="eclipse-kicker">
              Add by Player ID
            </label>
            <div className="flex gap-2">
              <Input
                id="social-player-id"
                value={playerIdInput}
                onChange={(e) => setPlayerIdInput(e.target.value)}
                placeholder="ABCD-EFGH-JK23"
                autoComplete="off"
                spellCheck={false}
                maxLength={14}
                className="h-11 min-w-0 bg-background/65 font-mono text-base tracking-wider"
              />
              <Button
                type="submit"
                variant="hero"
                disabled={busyKey === "add-friend" || !playerIdInput.trim()}
                className="h-11 shrink-0"
              >
                {busyKey === "add-friend" ? <Loader2 className="animate-spin" /> : <UserPlus />}
                Add
              </Button>
            </div>
            {journey.profile && (
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">Your Player ID</p>
                <CopyPlayerId playerId={journey.profile.playerId} />
              </div>
            )}
          </form>

          <div aria-live="polite" className="empty:hidden space-y-2">
            {error && (
              <p className="animate-rise-in rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                {error}
              </p>
            )}
            {message && (
              <p className="animate-rise-in rounded-lg border border-primary/40 bg-primary/10 px-3 py-2.5 text-sm text-foreground">
                {message}
              </p>
            )}
          </div>

          {social.isLoading && (
            <p
              role="status"
              className="eclipse-list-item flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin text-primary" />
              Gathering companions…
            </p>
          )}

          {social.isError && !snapshot && (
            <p role="status" className="eclipse-list-item px-4 py-4 text-sm text-destructive">
              Your friends and invitations couldn&apos;t load. Try reopening Social.
            </p>
          )}
          {incomingInvites.length > 0 && (
            <Section title="Let's Play" icon={Swords}>
              {incomingInvites.map(({ invite, from }) => (
                <div
                  key={invite.id}
                  className="eclipse-list-item flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{from.username}</p>
                    <p className="font-mono text-[10px] tracking-wider text-muted-foreground">
                      {formatPlayerId(from.playerId)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">wants to play now</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="hero"
                      disabled={busyKey === `invite-ready-${invite.id}`}
                      onClick={() =>
                        runAction(`invite-ready-${invite.id}`, () =>
                          runRespondInvite({ data: { inviteId: invite.id, ready: true } }),
                        )
                      }
                    >
                      {busyKey === `invite-ready-${invite.id}` ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Check />
                      )}
                      Ready
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyKey === `invite-later-${invite.id}`}
                      onClick={() =>
                        runAction(`invite-later-${invite.id}`, () =>
                          runRespondInvite({ data: { inviteId: invite.id, ready: false } }),
                        )
                      }
                    >
                      Maybe later
                    </Button>
                  </div>
                </div>
              ))}
            </Section>
          )}

          {incoming.length > 0 && (
            <Section title="Friend requests" icon={UserPlus}>
              {incoming.map((req) => (
                <RequestRow
                  key={req.friendshipId}
                  request={req}
                  busyKey={busyKey}
                  onAccept={() =>
                    runAction(`friend-accept-${req.friendshipId}`, () =>
                      runRespondFriend({ data: { friendshipId: req.friendshipId, accept: true } }),
                    )
                  }
                  onDecline={() =>
                    runAction(`friend-decline-${req.friendshipId}`, () =>
                      runRespondFriend({ data: { friendshipId: req.friendshipId, accept: false } }),
                    )
                  }
                />
              ))}
            </Section>
          )}

          {outgoing.length > 0 && (
            <Section title="Outgoing requests" icon={Clock3}>
              {outgoing.map((req) => (
                <div key={req.friendshipId} className="eclipse-list-item flex items-center gap-3 p-3">
                  <AvatarMark name={req.profile.username} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{req.profile.username}</p>
                    <p className="font-mono text-[10px] tracking-wider text-muted-foreground">
                      {formatPlayerId(req.profile.playerId)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Waiting for answer…</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyKey === `friend-cancel-${req.friendshipId}`}
                    onClick={() =>
                      runAction(`friend-cancel-${req.friendshipId}`, () =>
                        runRemoveFriendship({ data: { friendshipId: req.friendshipId } }),
                      )
                    }
                  >
                    {busyKey === `friend-cancel-${req.friendshipId}` ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <X />
                    )}
                    Cancel
                  </Button>
                </div>
              ))}
            </Section>
          )}

          {friends.some((f) => f.heroes.length > 0) && (
            <section className="eclipse-panel">
              <p className="eclipse-kicker">Warband heroes</p>
              <h2 className="mt-1 font-display text-lg text-foreground">Primary characters</h2>
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {friends.flatMap((f) => {
                  const hero = f.heroes.find((h) => h.isPrimary) ?? f.heroes[0];
                  if (!hero) return [];
                  return [
                    <li
                      key={`${f.friendshipId}-${hero.firstName}`}
                      className="eclipse-list-item min-w-[11rem] flex-row items-center gap-2"
                    >
                      <span className="eclipse-avatar size-10">
                        {hero.avatarUrl ? (
                          <img src={hero.avatarUrl} alt="" />
                        ) : (
                          <span className="grid size-full place-items-center text-xs font-bold text-primary">
                            {hero.firstName.slice(0, 1)}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] text-muted-foreground">
                          {f.profile.username}
                        </span>
                        <span className="block truncate text-sm font-semibold text-foreground">
                          {hero.firstName} {hero.lastName}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {hero.level != null ? `L${hero.level}` : "L—"}
                          {hero.className ? ` · ${hero.className}` : ""}
                        </span>
                      </span>
                    </li>,
                  ];
                })}
              </ul>
            </section>
          )}

          <Section title="Friends" icon={Users}>
            {friends.length > 3 && (
              <div className="px-1 pb-2">
                <Input
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  placeholder="Filter friends…"
                  aria-label="Filter friends"
                  className="h-9"
                />
              </div>
            )}
            {!social.isLoading && (snapshot || !social.isError) && friends.length === 0 && (
              <div className="eclipse-list-item flex items-center gap-3 px-4 py-5 text-sm text-muted-foreground">
                <Users className="size-4 shrink-0 text-primary" aria-hidden />
                No friends yet. Copy your Player ID above, or add theirs to start a warband.
              </div>
            )}
            {friends.length > 0 && visibleFriends.length === 0 && (
              <div className="eclipse-list-item px-4 py-4 text-sm text-muted-foreground">
                No friends match this filter.
              </div>
            )}
            {visibleFriends.map((friend) => (
              <FriendRow
                key={friend.friendshipId}
                friend={friend}
                selfId={journey.user?.id}
                busyKey={busyKey}
                onPlay={() =>
                  runAction(`play-${friend.profile.id}`, () =>
                    runSendInvite({ data: { toUserId: friend.profile.id } }),
                  )
                }
                onCancelInvite={() =>
                  friend.invite
                    ? runAction(`cancel-play-${friend.invite.id}`, () =>
                        runCancelInvite({ data: { inviteId: friend.invite!.id } }),
                      )
                    : Promise.resolve()
                }
                onRespondInvite={(ready) =>
                  friend.invite
                    ? runAction(`respond-play-${friend.invite.id}`, () =>
                        runRespondInvite({ data: { inviteId: friend.invite!.id, ready } }),
                      )
                    : Promise.resolve()
                }
                onRemove={() =>
                  runAction(`unfriend-${friend.friendshipId}`, () =>
                    runRemoveFriendship({ data: { friendshipId: friend.friendshipId } }),
                  )
                }
              />
            ))}
          </Section>
      </div>
    </AppShell>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Users;
  children: ReactNode;
}) {
  return (
    <section className="eclipse-panel flex flex-col gap-3 [&_button]:min-h-11">
      <h2 className="flex items-center gap-2 font-display text-lg text-foreground">
        <Icon className="size-4 text-primary" aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}

function AvatarMark({ name }: { name: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/70 text-sm font-semibold text-primary">
      {name.slice(0, 1).toUpperCase() || <UserRound className="size-4" />}
    </span>
  );
}

function RequestRow({
  request,
  busyKey,
  onAccept,
  onDecline,
}: {
  request: FriendRequestCard;
  busyKey: string | null;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="eclipse-list-item flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AvatarMark name={request.profile.username} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{request.profile.username}</p>
          <p className="font-mono text-[10px] tracking-wider text-muted-foreground">
            {formatPlayerId(request.profile.playerId)}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="hero"
          disabled={busyKey === `friend-accept-${request.friendshipId}`}
          onClick={onAccept}
        >
          {busyKey === `friend-accept-${request.friendshipId}` ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Check />
          )}
          Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busyKey === `friend-decline-${request.friendshipId}`}
          onClick={onDecline}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

function InviteBadge({
  status,
  outbound,
}: {
  status: NonNullable<FriendCard["invite"]>["status"];
  outbound: boolean;
}) {
  const label =
    status === "sent"
      ? outbound
        ? "Invite sent"
        : "Invite received"
      : status === "ready"
        ? "Ready"
        : "Maybe later";

  return (
    <span
      className={cn(
        "rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        status === "ready" && "bg-primary/15 text-primary",
        status === "sent" && "bg-accent/15 text-accent",
        status === "maybe_later" && "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </span>
  );
}

function FriendRow({
  friend,
  selfId,
  busyKey,
  onPlay,
  onCancelInvite,
  onRespondInvite,
  onRemove,
}: {
  friend: FriendCard;
  selfId: string | undefined;
  busyKey: string | null;
  onPlay: () => void;
  onCancelInvite: () => void;
  onRespondInvite: (ready: boolean) => void;
  onRemove: () => void;
}) {
  const invite = friend.invite;
  const outbound = !!invite && invite.fromUser === selfId;
  const inboundOpen = !!invite && invite.toUser === selfId && invite.status === "sent";
  const canSend = invite?.status !== "sent";

  const primary = friend.heroes.find((h) => h.isPrimary) ?? friend.heroes[0];

  return (
    <div className="eclipse-list-item flex flex-col gap-3 p-3">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-background/70">
          {primary?.avatarUrl ? (
            <img
              src={primary.avatarUrl}
              alt=""
              className="size-full object-cover object-top"
              draggable={false}
            />
          ) : (
            <span className="text-sm font-semibold text-primary">
              {friend.profile.username.slice(0, 1).toUpperCase()}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-foreground">{friend.profile.username}</p>
            {invite && <InviteBadge status={invite.status} outbound={outbound} />}
          </div>
          <p className="font-mono text-[10px] tracking-wider text-muted-foreground">
            {formatPlayerId(friend.profile.playerId)}
          </p>
          {primary ? (
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {primary.level != null ? `Level ${primary.level}` : "Level —"}{" "}
              {primary.className ?? `${primary.firstName} ${primary.lastName}`}
              {friend.heroes.length > 1 ? ` · +${friend.heroes.length - 1} more` : ""}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">No heroes shared yet</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {inboundOpen ? (
          <>
            <Button
              size="sm"
              variant="hero"
              disabled={busyKey === `respond-play-${invite!.id}`}
              onClick={() => onRespondInvite(true)}
            >
              Ready
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busyKey === `respond-play-${invite!.id}`}
              onClick={() => onRespondInvite(false)}
            >
              Maybe later
            </Button>
          </>
        ) : outbound && invite?.status === "sent" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={busyKey === `cancel-play-${invite.id}`}
            onClick={onCancelInvite}
          >
            {busyKey === `cancel-play-${invite.id}` ? <Loader2 className="animate-spin" /> : null}
            Cancel invite
          </Button>
        ) : (
          <Button
            size="sm"
            variant="hero"
            disabled={!canSend || busyKey === `play-${friend.profile.id}`}
            onClick={onPlay}
          >
            {busyKey === `play-${friend.profile.id}` ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Swords />
            )}
            Let&apos;s Play
          </Button>
        )}

        <Button
          size="sm"
          variant="ghost"
          disabled={busyKey === `unfriend-${friend.friendshipId}`}
          onClick={onRemove}
          className="ml-auto text-muted-foreground"
        >
          {busyKey === `unfriend-${friend.friendshipId}` ? (
            <Loader2 className="animate-spin" />
          ) : (
            <X />
          )}
          Remove
        </Button>
      </div>
    </div>
  );
}
