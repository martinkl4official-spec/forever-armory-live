/**
 * Disposable-database checks for sharing, friendship transitions, invites, and roster writes.
 * Requires a local Supabase stack. Does not touch production.
 *
 *   npx supabase start
 *   node scripts/db-reliability-test.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.API_URL;
const anon = process.env.SUPABASE_ANON_KEY ?? process.env.ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SERVICE_ROLE_KEY;

if (!url || !anon || !service) {
  console.error(
    "Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY for the local stack.",
  );
  process.exit(2);
}
let endpoint;
try {
  endpoint = new URL(url);
} catch {
  console.error("Refusing to run reliability writes against an invalid Supabase URL.");
  process.exit(2);
}

const localHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);
if (
  !localHosts.has(endpoint.hostname) ||
  !["http:", "https:"].includes(endpoint.protocol) ||
  endpoint.username ||
  endpoint.password
) {
  console.error("Refusing to run reliability writes against a non-local Supabase URL.");
  process.exit(2);
}

const admin = createClient(url, service, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function userClient(accessToken) {
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

async function createUser(label) {
  const email = `${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
  const password = "Reliability-test-1";
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username: label.slice(0, 20) },
  });
  if (created.error || !created.data.user) throw created.error ?? new Error("create user failed");
  const signed = await createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.session) throw signed.error ?? new Error("sign in failed");
  return {
    id: created.data.user.id,
    token: signed.data.session.access_token,
    client: userClient(signed.data.session.access_token),
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const owner = await createUser("owner");
const other = await createUser("other");
const third = await createUser("third");

const token = globalThis.crypto.randomUUID().replaceAll("-", "");
const inserted = await owner.client
  .from("intel_talent_builds")
  .insert({
    user_id: owner.id,
    name: "Shared test",
    notes: "private note",
    class_slug: "hunter",
    allocation: {},
    share_enabled: true,
    share_token: token,
  })
  .select("id")
  .single();
assert(!inserted.error, `owner insert failed: ${inserted.error?.message}`);

const leaked = await other.client
  .from("intel_talent_builds")
  .select("id, notes, share_token, hero_id")
  .eq("share_token", token);
assert(!leaked.error, leaked.error?.message ?? "leak query failed");
assert((leaked.data ?? []).length === 0, "unrelated account could read a shared row directly");

const shared = await other.client.rpc("get_shared_talent_build", { p_token: token });
assert(!shared.error, shared.error?.message ?? "rpc failed");
assert(shared.data?.name === "Shared test", "valid token did not return the build");
assert(shared.data?.notes == null, "shared projection exposed notes");
assert(shared.data?.share_token == null, "shared projection exposed the token");

const revoked = await owner.client
  .from("intel_talent_builds")
  .update({ share_enabled: false, share_token: null })
  .eq("id", inserted.data.id);
assert(!revoked.error, revoked.error?.message ?? "revoke failed");
const afterRevoke = await other.client.rpc("get_shared_talent_build", { p_token: token });
assert(afterRevoke.data == null, "revoked token still returned a build");

const wrong = await other.client.rpc("get_shared_talent_build", {
  p_token: globalThis.crypto.randomUUID().replaceAll("-", ""),
});
assert(wrong.data == null, "unknown token returned a build");

const friendship = await owner.client
  .from("friendships")
  .insert({
    requester_id: owner.id,
    addressee_id: other.id,
    status: "pending",
  })
  .select("id")
  .single();
assert(!friendship.error, friendship.error?.message ?? "friend request failed");

const selfAccept = await owner.client
  .from("friendships")
  .update({ status: "accepted" })
  .eq("id", friendship.data.id)
  .select("id");
assert((selfAccept.data ?? []).length === 0, "requester was able to accept their own request");

const accepted = await other.client
  .from("friendships")
  .update({ status: "accepted", responded_at: new Date().toISOString() })
  .eq("id", friendship.data.id)
  .select("id");
assert((accepted.data ?? []).length === 1, "addressee could not accept a pending request");

const reopen = await other.client
  .from("friendships")
  .update({ status: "declined" })
  .eq("id", friendship.data.id)
  .select("id");
assert((reopen.data ?? []).length === 0, "addressee changed an already accepted friendship");

const invite = await owner.client
  .from("play_invites")
  .insert({ from_user: owner.id, to_user: other.id, status: "sent" })
  .select("id")
  .single();
assert(!invite.error, invite.error?.message ?? "invite insert failed");
const duplicate = await other.client
  .from("play_invites")
  .insert({ from_user: other.id, to_user: owner.id, status: "sent" });
assert(duplicate.error?.code === "23505", "duplicate open invite was not rejected");

const strangerInvite = await third.client
  .from("play_invites")
  .insert({ from_user: third.id, to_user: owner.id, status: "sent" });
assert(Boolean(strangerInvite.error), "non-friend invite was accepted");

const answered = await other.client
  .from("play_invites")
  .update({ status: "ready" })
  .eq("id", invite.data.id)
  .select("id");
assert(!answered.error && answered.data?.length === 1, "recipient could not answer an open invite");
const deleteAnswered = await owner.client
  .from("play_invites")
  .delete()
  .eq("id", invite.data.id)
  .select("id");
assert(
  !deleteAnswered.error && deleteAnswered.data?.length === 0,
  "sender deleted an answered invite",
);

const heroA = await owner.client
  .from("heroes")
  .insert({
    user_id: owner.id,
    first_name: "Alpha",
    last_name: "One",
    is_primary: true,
  })
  .select("id, is_primary")
  .single();
assert(!heroA.error, heroA.error?.message ?? "hero insert failed");
const heroB = await owner.client
  .from("heroes")
  .insert({
    user_id: owner.id,
    first_name: "Bravo",
    last_name: "Two",
    is_primary: false,
  })
  .select("id")
  .single();
assert(!heroB.error, heroB.error?.message ?? "second hero failed");

const directDemotion = await owner.client
  .from("heroes")
  .update({ is_primary: false })
  .eq("id", heroA.data.id);
assert(directDemotion.error?.code === "42501", "owner could directly demote their primary");

const directDeletion = await owner.client.from("heroes").delete().eq("id", heroA.data.id);
assert(directDeletion.error?.code === "42501", "owner could directly delete their primary");

const metadata = await owner.client
  .from("heroes")
  .update({ level: 20 })
  .eq("id", heroA.data.id)
  .select("id");
assert(
  !metadata.error && metadata.data?.length === 1,
  "unrelated hero metadata updates stopped working",
);

const switched = await owner.client.rpc("set_primary_hero", { p_hero_id: heroB.data.id });
assert(!switched.error, switched.error?.message ?? "set primary failed");
const primaries = await owner.client.from("heroes").select("id, is_primary").eq("is_primary", true);
assert(
  (primaries.data ?? []).length === 1 && primaries.data[0].id === heroB.data.id,
  "primary switch left the roster inconsistent",
);

const stolen = await other.client.rpc("set_primary_hero", { p_hero_id: heroB.data.id });
assert(Boolean(stolen.error), "another account changed someone else's primary hero");

const gear = await owner.client
  .from("intel_gear_sets")
  .insert({
    user_id: owner.id,
    name: "Map pins",
    slots: {},
  })
  .select("id")
  .single();
assert(!gear.error, `owner gear set insert failed: ${gear.error?.message}`);
const gearRead = await owner.client
  .from("intel_gear_sets")
  .select("id, name")
  .eq("id", gear.data.id);
assert((gearRead.data ?? []).length === 1, "owner could not read their gear set");
const gearLeak = await other.client.from("intel_gear_sets").select("id").eq("id", gear.data.id);
assert((gearLeak.data ?? []).length === 0, "another account read a private gear set");

const foreignHero = await owner.client.from("intel_gear_sets").insert({
  user_id: owner.id,
  hero_id: heroB.data.id,
  name: "Owned hero",
  slots: {},
});
assert(!foreignHero.error, foreignHero.error?.message ?? "owned hero gear set failed");

const removedPrimary = await owner.client.rpc("remove_hero", { p_hero_id: heroB.data.id });
assert(!removedPrimary.error && removedPrimary.data === 1, "primary removal RPC failed");
const successor = await owner.client.from("heroes").select("id").eq("is_primary", true);
assert(
  !successor.error && successor.data?.length === 1 && successor.data[0].id === heroA.data.id,
  "primary removal did not promote the remaining hero",
);

const firstRacingInserts = await Promise.all(
  ["First", "Second"].map((firstName) =>
    third.client
      .from("heroes")
      .insert({
        user_id: third.id,
        first_name: firstName,
        last_name: "Three",
        is_primary: false,
      })
      .select("id, is_primary")
      .single(),
  ),
);
assert(
  firstRacingInserts.every(({ error }) => !error),
  "concurrent first inserts did not both succeed",
);
assert(
  firstRacingInserts.filter(({ data }) => data?.is_primary).length === 1,
  "concurrent first inserts did not yield exactly one primary",
);

console.log("db reliability checks passed");
