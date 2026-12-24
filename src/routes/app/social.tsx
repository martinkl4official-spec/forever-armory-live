import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Clock3,
  Loader2,
  MoreHorizontal,
  ArrowUpRight,
  Inbox,
  RefreshCw,
  Search,
  Swords,
  UserPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { AppShell } from "@/components/eclipse/AppShell";
import { ArmoryMasthead } from "@/components/eclipse/ArmoryMasthead";
import { CopyPlayerId } from "@/components/eclipse/CopyPlayerId";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { HoldToConfirm } from "@/components/ui/hold-to-confirm";
import { Input } from "@/components/ui/input";
import { guardJourney } from "@/lib/journey-guard";
import { formatPlayerId, normalizePlayerId } from "@/lib/player-id";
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
  validateSearch: z.object({
    section: z.enum(["friends", "invitations"]).optional().catch(undefined),
  }),
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Warband — Forever Armory" }] }),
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

  const [addingFriend, setAddingFriend] = useState(false);
  const [playerIdInput, setPlayerIdInput] = useState("");
  const inbox = Route.useSearch().section === "invitations";
  const [removing, setRemoving] = useState<FriendCard | null>(null);
  const actionLock = useRef(false);
  const [friendFilter, setFriendFilter] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const social = useQuery({
    queryKey: ["social-snapshot"],
    queryFn: () => loadSocial(),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["social-snapshot"] });
  }

  async function runAction(
    key: string,
    action: () => Promise<{ ok: boolean; message?: string }>,
    okMsg?: string,
  ): Promise<boolean> {
    if (actionLock.current) return false;
    actionLock.current = true;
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
      actionLock.current = false;
      setBusyKey(null);
    }
  }

  async function onAddFriend(e: FormEvent) {
    e.preventDefault();
    const playerId = normalizePlayerId(playerIdInput);
    if (!playerId) {
      setMessage(null);
      setError("Enter a valid 12-character Player ID.");
      return;
    }
    const ok = await runAction(
      "add-friend",
      () => runSendFriend({ data: { playerId } }),
      "Friend request sent.",
    );
    if (ok) {
      setPlayerIdInput("");
      setAddingFriend(false);
    }
  }

  const snapshot = social.data;
  const incoming = snapshot?.requests.filter((r) => r.direction === "incoming") ?? [];
  const outgoing = snapshot?.requests.filter((r) => r.direction === "outgoing") ?? [];
  const friends = snapshot?.friends ?? [];
  const friendQ = friendFilter.trim().toLowerCase();
  const visibleFriends = friends.filter(({ profile, heroes }) => {
    const terms = [
      profile.username,
      profile.playerId,
      formatPlayerId(profile.playerId),
      ...heroes.map((hero) =>
        [hero.firstName, hero.lastName, hero.className, hero.faction].join(" "),
      ),
    ];
    return friendQ
      .split(/\s+/)
      .every((part) => terms.some((term) => term.toLowerCase().includes(part)));
  });
  const incomingInvites = snapshot?.incomingInvites ?? [];
  const sentInvites = friends.flatMap((friend) =>
    friend.invite?.status === "sent" && friend.invite.fromUser === journey.user?.id
      ? [{ friend, invite: friend.invite }]
      : [],
  );
  const busy = busyKey !== null;

  const socialBadge = incoming.length + incomingInvites.length;

  return (
    <AppShell profile={journey.profile} active="social" socialBadge={socialBadge} wide>
      <div className="warband-page">
        <ArmoryMasthead
          title="Warband Hearth"
          icon={Users}
          scene="hearth"
          className="warband-header"
        >
          {journey.profile && (
            <div className="warband-player-id">
              <small>Your Player ID</small>
              <CopyPlayerId playerId={journey.profile.playerId} />
            </div>
          )}
        </ArmoryMasthead>
        <div className="warband-toolbar">
          <nav className="warband-nav" aria-label="Warband views">
            <Link
              to="/app/social"
              search={{ section: "friends" }}
              aria-current={!inbox ? "page" : undefined}
            >
              <Users size={16} aria-hidden /> Friends
              {snapshot && <span>{friends.length}</span>}
            </Link>
            <Link
              to="/app/social"
              search={{ section: "invitations" }}
              aria-current={inbox ? "page" : undefined}
            >
              <Inbox size={16} aria-hidden /> Invitations
              {socialBadge > 0 && <span className="warband-unread">{socialBadge}</span>}
            </Link>
          </nav>
          {!inbox && (
            <Dialog
              open={addingFriend}
              onOpenChange={(open) => {
                if (busy) return;
                setError(null);
                setAddingFriend(open);
              }}
            >
              <DialogTrigger asChild>
                <Button type="button" variant="hero" className="warband-add-trigger">
                  <UserPlus size={17} aria-hidden /> Add a friend
                </Button>
              </DialogTrigger>
              <DialogContent variant="sheet" className="warband-add-dialog">
                <DialogTitle>Add a friend</DialogTitle>
                <DialogDescription>
                  Ask your friend for the Player ID on their Warband page.
                </DialogDescription>
                <form onSubmit={onAddFriend}>
                  <label htmlFor="social-player-id">Friend’s Player ID</label>
                  <div className="warband-add-fields">
                    <Input
                      id="social-player-id"
                      value={playerIdInput}
                      onChange={(event) => setPlayerIdInput(event.target.value)}
                      placeholder="ABCD-EFGH-JK23"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={24}
                      className="min-w-0 font-mono"
                    />
                    <Button type="submit" variant="hero" disabled={busy || !playerIdInput.trim()}>
                      {busyKey === "add-friend" ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <UserPlus />
                      )}
                      Send request
                    </Button>
                  </div>
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </form>
              </DialogContent>
            </Dialog>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Refresh warband"
            title="Refresh warband"
            disabled={social.isFetching}
            onClick={() => void social.refetch()}
          >
            <RefreshCw className={cn(social.isFetching && "animate-spin")} aria-hidden />
          </Button>
        </div>

        <div aria-live="polite" className="empty:hidden space-y-2">
          {error && !addingFriend && (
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

        {social.isRefetchError && snapshot && (
          <p role="status" className="warband-empty">
            Couldn’t refresh. Showing your last loaded warband.
          </p>
        )}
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
            Your friends and invitations couldn&apos;t load.{" "}
            <button type="button" className="underline" onClick={() => void social.refetch()}>
              Try again
            </button>
          </p>
        )}
        {inbox && snapshot && socialBadge + outgoing.length + sentInvites.length === 0 && (
          <p className="warband-empty">No pending invitations.</p>
        )}
        {inbox && incomingInvites.length > 0 && (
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
                    disabled={busyKey !== null}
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
                    disabled={busyKey !== null}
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

        {inbox && incoming.length > 0 && (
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

        {inbox && sentInvites.length > 0 && (
          <Section title="Sent play invites" icon={Clock3}>
            {sentInvites.map(({ friend, invite }) => (
              <div key={invite.id} className="eclipse-list-item warband-inbox-row">
                <AvatarMark name={friend.profile.username} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{friend.profile.username}</p>
                  <p className="text-xs text-muted-foreground">Waiting for a response</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      `cancel-play-${invite.id}`,
                      () => runCancelInvite({ data: { inviteId: invite.id } }),
                      "Play invite cancelled.",
                    )
                  }
                >
                  Cancel invite
                </Button>
              </div>
            ))}
          </Section>
        )}

        {inbox && outgoing.length > 0 && (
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
                  disabled={busyKey !== null}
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

        {!inbox && (
          <Section title="Friends" icon={Users}>
            {friends.length > 0 && (
              <div className="warband-search">
                <Search size={17} aria-hidden />
                <Input
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  placeholder="Search players, heroes or classes"
                  aria-label="Search friends"
                  type="search"
                />
              </div>
            )}
            {!social.isLoading && (snapshot || !social.isError) && friends.length === 0 && (
              <div className="eclipse-list-item flex items-center gap-3 px-4 py-5 text-sm text-muted-foreground">
                <Users className="size-4 shrink-0 text-primary" aria-hidden />
                No friends yet. Share your Player ID or add a friend to play together.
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
                  runAction(
                    `play-${friend.profile.id}`,
                    () => runSendInvite({ data: { toUserId: friend.profile.id } }),
                    "Play invite sent.",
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
                onRemove={() => {
                  setError(null);
                  setRemoving(friend);
                }}
              />
            ))}
          </Section>
        )}
        <Dialog
          open={removing !== null}
          onOpenChange={(open) => {
            if (!open && !busy) setRemoving(null);
          }}
        >
          <DialogContent>
            <DialogTitle>Remove {removing?.profile.username}?</DialogTitle>
            <DialogDescription>
              You’ll need to send a new friend request to reconnect. Hold and release to confirm, or
              activate Remove friend with the keyboard.
            </DialogDescription>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" disabled={busy} onClick={() => setRemoving(null)}>
                Keep friend
              </Button>
              <HoldToConfirm
                disabled={busy}
                onConfirm={async () => {
                  if (
                    removing &&
                    (await runAction(
                      "remove-friend",
                      () => runRemoveFriendship({ data: { friendshipId: removing.friendshipId } }),
                      "Friend removed.",
                    ))
                  ) {
                    setRemoving(null);
                  }
                }}
              >
                Remove friend
              </HoldToConfirm>
            </div>
          </DialogContent>
        </Dialog>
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
    <section className="warband-panel">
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
        <Button size="sm" variant="hero" disabled={busyKey !== null} onClick={onAccept}>
          {busyKey === `friend-accept-${request.friendshipId}` ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Check />
          )}
          Accept
        </Button>
        <Button size="sm" variant="outline" disabled={busyKey !== null} onClick={onDecline}>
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
  const [showHeroes, setShowHeroes] = useState(false);
  const heroLink = useRef<HTMLButtonElement>(null);

  return (
    <div className="eclipse-list-item warband-friend p-3">
      <div className="warband-friend-identity flex min-w-0 items-start gap-3">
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
            <button
              ref={heroLink}
              type="button"
              className="warband-hero-link"
              onClick={() => setShowHeroes(true)}
            >
              <span>
                {primary.firstName} {primary.lastName}
              </span>
              <span className="text-muted-foreground">
                {[
                  primary.level != null && `Level ${primary.level}`,
                  primary.className,
                  friend.heroes.length > 1 && `+${friend.heroes.length - 1} more`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">No heroes shared yet</p>
          )}
        </div>
      </div>

      <div className="warband-friend-actions flex flex-wrap gap-2">
        {inboundOpen ? (
          <>
            <Button
              size="sm"
              variant="hero"
              disabled={busyKey !== null}
              onClick={() => onRespondInvite(true)}
            >
              Ready
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busyKey !== null}
              onClick={() => onRespondInvite(false)}
            >
              Maybe later
            </Button>
          </>
        ) : outbound && invite?.status === "sent" ? (
          <Button size="sm" variant="outline" disabled={busyKey !== null} onClick={onCancelInvite}>
            {busyKey === `cancel-play-${invite.id}` ? <Loader2 className="animate-spin" /> : null}
            Cancel invite
          </Button>
        ) : (
          <Button size="sm" variant="hero" disabled={!canSend || busyKey !== null} onClick={onPlay}>
            {busyKey === `play-${friend.profile.id}` ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Swords />
            )}
            Let&apos;s Play
          </Button>
        )}
      </div>
      <Dialog open={showHeroes} onOpenChange={setShowHeroes}>
        <DialogContent
          variant="sheet"
          className="warband-hero-sheet"
          onCloseAutoFocus={(event) => {
            if (heroLink.current) {
              event.preventDefault();
              heroLink.current.focus();
            }
          }}
        >
          <DialogTitle>{friend.profile.username}’s heroes</DialogTitle>
          <DialogDescription>Open a hero to inspect their character and gear.</DialogDescription>
          <ul className="warband-hero-list">
            {friend.heroes.map((hero) => (
              <li key={JSON.stringify([hero.firstName, hero.lastName, hero.faction])}>
                <Link to="/lookup" search={{ first: hero.firstName, last: hero.lastName }}>
                  <AvatarMark name={hero.firstName} />
                  <span>
                    <strong>
                      {hero.firstName} {hero.lastName}
                    </strong>
                    <small>
                      {[
                        hero.level != null && `Level ${hero.level}`,
                        hero.className,
                        hero.isPrimary && "Primary",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <ArrowUpRight size={17} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="warband-friend-menu"
            aria-label={`More actions for ${friend.profile.username}`}
            disabled={busyKey !== null}
          >
            {busyKey === `unfriend-${friend.friendshipId}` ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <MoreHorizontal aria-hidden />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {primary && (
            <DropdownMenuItem onSelect={() => setShowHeroes(true)}>Inspect heroes</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={onRemove} className="text-destructive">
            Remove friend
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
