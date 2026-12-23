# APEX V5.2 reliability and security hardening

This pass implements the highest-impact findings from `PROFESSIONAL_AUDIT.md`. Changes are local. Nothing was committed, deployed, or applied to production.

## Environment

- Application checkout: `codex/rebirth` at `e4049df`, plus the uncommitted hardening changes in this report.
- Database work used a disposable local Supabase stack (`127.0.0.1:54321` / `54322`) started from the tracked migrations. Production credentials, the production database, and live user accounts were not used.
- Authorization checks used three independent local accounts created for the run: owner, unrelated signed-in player, and a third player with no friendship.
- The local stack was reset twice: once with only the two original migrations, to reproduce the old behavior, and once with the three new migrations, to verify the fixes.

## Priority results

### 1. Token-scoped sharing and private-field protection

Reproduced on the pre-hardening schema. An unrelated signed-in account selected `intel_talent_builds` with `share_enabled = true` and received the owner’s private `notes` (`private note`) and share token. The old policy allowed any authenticated reader when sharing was enabled; it did not require the token.

Fix: `supabase/migrations/20261222120100_sharing_token_hardening.sql` drops the broad shared-read policies on talent builds, gear sets, and build plans. `get_shared_talent_build(token)` returns only name, description, activity, class, level cap, allocation, points, and updated time. Notes, hero id, owner id, and the token are omitted. Execute is granted to `authenticated` only.

Verified after the migration:

- Unrelated account direct read of shared rows returned 0 rows.
- Valid token RPC returned the build name and no notes.
- Revoked token and unknown token returned nothing.
- Anonymous RPC was denied.

`getSharedTalentBuild` now requires a signed-in user and calls the RPC. If the function is not present yet, the previous lookup remains, but after this migration that lookup cannot see another account’s row.

### 2. Friendship and invitation state validation

Reproduced on the pre-hardening schema. After a request was accepted, the addressee could update the same row from `accepted` to `declined`. The sender could delete an invite after it had already been answered.

Fix: `20261222120515_social_state_hardening.sql` requires friendship updates to start from `pending` and invite updates to start from `sent`. Invite deletion is limited to the sender and only while status is `sent`.

Verified after the migration: flipping an accepted friendship updated 0 rows, and deleting an answered invite deleted 0 rows.

### 3. Database outage versus empty roster

Source behavior before the fix: `listMyHeroes` returned `[]` on a read error, and `getJourneyState` used hero count `0` or a signed-out shape when Supabase failed. Home and Heroes already had unavailable UI, but those paths never ran because the server reported an empty roster.

Fix:

- `listMyHeroes` throws `Roster unavailable.` on a storage error.
- Journey state sets `unavailable` when profile or hero reads fail, or when the auth check throws.
- A signed-in unavailable state stays on the app step instead of first-run hero selection.
- An unavailable state with no verified user throws instead of sending the visitor to Welcome or sign-in.

Unit coverage: `src/test/reliability-hardening.test.ts`. A live Supabase outage was not induced against production.

### 4. Atomic primary-hero updates

Reproduced on the pre-hardening schema. Clearing the current primary and then promoting another hero is two statements. After the clear, both heroes had `is_primary = false`.

Fix: `20261222120522_roster_atomicity.sql` adds `set_primary_hero` and `remove_hero`, which lock the owner’s roster and finish in one transaction. A first-primary trigger marks the first hero when the roster has none. The server calls the RPCs and falls back to the previous statements only if the functions are not installed yet. A primary-index conflict on insert is retried and is no longer reported as a duplicate character.

Verified after the migration: the owner switched primary and exactly one primary remained. Another account could not change that roster.

### 5. Duplicate open invitations

Reproduced on the pre-hardening schema. Two inserts of an open invite between the same pair both succeeded.

Fix: partial unique index `play_invites_one_open_pair` on the unordered pair where status is `sent`. `sendPlayInvite` maps `23505` to the existing “already an open play invite” message.

Verified after the migration: the second open invite failed with `23505`. A non-friend invite was still rejected.

### 6. Authenticated gear-set failure

Not reproduced. On the original schema, an authenticated owner inserted and read an `intel_gear_sets` row successfully. Local grants allow `authenticated` to select and insert, and the owner policy is `user_id = auth.uid()`. After hardening, the same owner insert and read still succeeded, and an unrelated account could not read that row.

The reported Map Table failure remains unverified against production. Possible remaining causes are an unapplied intelligence migration, a session/cookie mismatch, or a production grant that differs from this local stack. No code change was made solely for an unreproduced failure. The Map Table already shows the storage error and keeps local pins.

Also added, and verified with an owned hero: gear sets, talent builds, plans, and snapshots now reject a `hero_id` that does not belong to the same account.

### 7. CI, database tests, and release artifacts

- Added `.github/workflows/ci.yml`: `npm ci`, TypeScript, Vitest, and production build, plus a summary of the commit and large JS chunks.
- Added `scripts/db-reliability-test.mjs` and `npm run test:db`. The script refuses any Supabase URL that is not localhost.
- Production deploy paths were not changed to auto-run. Release still requires an explicit operator action.

The CI workflow has not run on GitHub yet because these changes are uncommitted.

### 8. Provider timeouts and partial coverage

- Blizzard OAuth now times out at 10 seconds and shares one in-flight token request.
- Dungeon recommendation checks stop starting new batches after 20 seconds, return the instances already checked, set `truncated`, and the dungeon panel says the time limit was reached.

Live ForeverDB and Blizzard latency were not measured in this pass.

### 9. Learning Room payload and offline cache

Fresh production build after the split:

| Artifact | Raw size |
| --- | ---: |
| Previous learning route chunk, from the audit | 766,617 bytes |
| `learning-DWCQkhjl.js` | 19.71 kB |
| Hunter class chunk | 113.63 kB |
| Warrior class chunk | 49.36 kB |

The room loads one class file. Editorial notes stay in the small shared normalizer. The service worker cache name is now `fa-shell-rebirth-4` / `fa-assets-rebirth-4`, and the asset cache is trimmed to 80 entries. Auth, Supabase, Blizzard, and server-function requests are still never cached.

Offline behavior on a phone was not rechecked in a browser during this pass.

### 10. Mobile and accessibility regression checks

Added `src/test/accessibility-regression.test.tsx`:

- Hold-to-confirm still activates from a keyboard click.
- Learning Room class, search, and level controls stay labelled, and search becomes enabled after the class file loads.

These are jsdom checks. They are not a substitute for a 320-pixel device pass, screen reader review, or contrast measurement. Those were not run here.

## Other reliability fix

Sign-out now returns failure when Supabase sign-out fails, and the button does not clear the private UI or navigate away in that case. A thrown failure shows a recoverable error. This was not rechecked in a signed-in browser session.

## Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx vitest run` | 42 files, 209 tests passed |
| `npx vite build` | Passed |
| Pre-hardening local reproduction | Shared notes leak, friendship flip, duplicate invites, answered-invite delete, and a primary-less roster all reproduced |
| Post-hardening `npm run test:db` | Passed with owner, unrelated, and third accounts |
| Post-hardening regression script | Direct shared read 0 rows; token RPC omitted notes; friendship flip 0 rows; duplicate invite `23505`; answered invite delete 0 rows; anon RPC denied |
| Authenticated gear-set read/write | Succeeded locally before and after hardening; original failure not reproduced |
| Production migration | Not applied |
| Deploy | Not performed |
| Signed-in production browser | Not run |

## Follow-up hardening and verification

Two additive migrations were applied only to the existing disposable Docker stack. No prior migration file was changed.

| Gap | Change | Local evidence |
| --- | --- | --- |
| Legacy duplicate open invites | 20261222120300_invite_deduplication_preflight.sql runs before the existing Social index migration on a fresh install. It locks invite writes, keeps the oldest open invite for each unordered pair (ties use the row ID), removes the surplus open rows, and creates the unique index in the same transaction. Answered rows remain intact. | A rollback-only fixture inserted opposing open invites and an answered invite. The oldest open row and answered row survived. The multi-account API rerun rejected a new duplicate with 23505 and let the recipient respond normally. |
| Direct writes could bypass primary-roster handling | 20261222121552_roster_write_boundary.sql revokes authenticated direct hero deletes and updates to is_primary. Owner-checked RPCs now perform these changes with elevated table privileges and explicit caller ownership checks. Inserts, primary changes and removals share a per-owner transaction lock. The insert trigger assigns the primary, and the migration promotes the oldest hero in any nonempty roster that had no primary. | A rollback-only fixture verified legacy backfill. The multi-account API rerun blocked direct demotion and deletion with 42501, allowed normal metadata updates, blocked cross-account promotion, and verified switching and removal with successor promotion. Two concurrent first inserts succeeded with exactly one primary. |
| URL guard accepted substrings | scripts/db-reliability-test.mjs parses the URL and requires an exact loopback hostname (localhost, 127.0.0.1, or ::1), HTTP(S), and no embedded credentials. | Six invalid or non-loopback inputs exited before constructing a Supabase client, including lookalike domains, localhost in a path or query, and embedded credentials. The same script passed with the real local HTTP endpoint. |

**Rerun:** npm run test:db passed with three fresh disposable accounts after applying both migrations. The share-token, friendship, invite, roster, and owner gear-set checks passed. The reported signed-in gear-set incident was still not reproduced locally. No production service, database, or credentials were used, and no commit or deployment was made.

## Remaining risks

- Production may not match the tracked migrations or local grants. Apply and retest on staging before production.
- Until the new migrations are applied, the app falls back to the previous share lookup and roster writes. The sharing leak stays open until `20261222120100_sharing_token_hardening.sql` is applied.
- Shared talent builds are still readable by any signed-in player who has the token. That matches the current import flow. There is no public anonymous share page.
- Profile rows remain readable to every signed-in player, which the Player ID lookup still uses.
- Compare’s empty-search restore, wishlist account scoping, CSP headers, and public lookup rate limits were outside this pass.
- Social snapshot reads are still unpaginated.
- The gear-set incident is still open until it is reproduced on the environment where it failed.
- CI has not executed remotely.
- No production backup or restore drill was run.

## Deployment instructions

Do not apply these migrations to production from this pass.

1. Review the five hardening migrations and apply them in timestamp order to a disposable database seeded from the existing migrations. For a database that already applied the three earlier hardening migrations, the preflight migration has an older timestamp. Include that pending migration explicitly when rehearsing the upgrade.
2. Run npm run test:db against the disposable loopback stack. The script intentionally rejects remote URLs. Use an independently authorized staging test for remote staging, with the same role and state-transition assertions.
3. On staging, verify token import, private-note isolation, primary changes and removals, invite deduplication, and owner gear-set reads using separate accounts.
4. Promote the application only after staging migration and verification. The existing app fallback paths still use the old sharing and roster behavior on databases with those functions missing.
5. Apply production migrations only as a separate, explicit operator step, then verify the deployed revision and authenticated gear-set reads.

Rollback of the application is a previous deployment. The migrations drop shared-read policies and replace update/delete policies. Rolling those back requires a separately reviewed migration; do not edit the applied files in place.
