# APEX V5.2 staging release gate

## Decision

**NO-GO for production.** The baseline upgrade and clean local install pass, including the high-priority share, roster and invitation checks. The production ledger and authenticated remote staging are still unverified. The candidate also accepts cross-account plan references and has outstanding dependency advisories. GitHub has supplied no CI run for the checkpoint.

This is a release-gate review of the checkout documented by PROFESSIONAL_AUDIT.md and APEX_RELIABILITY_REPORT.md. No push, deploy, production migration, write to production data, or relaxation of security controls took place.

## Recoverable checkpoint

- Starting HEAD and current branch were preserved. The alternate-index checkpoint recorded all 30 tracked/untracked changed paths, subject to normal Git ignores and a sensitive-path check. The original index and working-tree status matched before and after that operation.
- Recovery ref: **refs/checkpoints/apex-v5-2-c1a02e1602a1**.
- Exact snapshot: **c1a02e1602a1132025c250e2f0195a680e183976**. This local commit object is reachable through the checkpoint ref. It is not a new commit on the working branch. The release-gate report was written after the checkpoint.
- Use the ref to inspect the snapshot with the following read-only commands. To recover files safely, archive the ref into a separate directory and compare before copying anything over a working tree.

  ~~~powershell
  git show --stat refs/checkpoints/apex-v5-2-c1a02e1602a1
  git diff HEAD refs/checkpoints/apex-v5-2-c1a02e1602a1
  ~~~

## Migration order and compatibility

| Order | Version and migration | Purpose |
| --- | --- | --- |
| 1 | 20261120200108 journey_foundation | Base profiles, heroes, friendships, invites and RLS |
| 2 | 20261203145402 intelligence_v4_foundation | Base gear, talents, plans, snapshots, sources and sharing policies |
| 3 | 20261222120100 sharing_token_hardening | Owner-only table access and authenticated token RPC with minimal projection |
| 4 | 20261222120300 invite_deduplication_preflight | Lock invite table writes, preserve oldest open invite per unordered pair, retain answered history, and create unique partial index |
| 5 | 20261222120515 social_state_hardening | Require open prior states for responses/deletion. The index statement is guarded when preflight has created it |
| 6 | 20261222120522 roster_atomicity | Introduce transactional roster RPCs and ownership validation for hero references |
| 7 | 20261222121552 roster_write_boundary | Revoke direct primary flag writes/deletes, serialize roster operations and repair missing primary flags |

The fresh disposable ledger matched this order exactly. The baseline upgrade was run from a ledger containing only the first two versions. No linked Supabase project or explicitly identified read-only production ledger access was available. This table is the **rehearsed repository order**, not a claim about the deployed ledger. If 20261222120515 is already installed while 20261222120300 is missing, preview the pending older migration with include-all and require explicit ledger review. Do not repair migration history to manufacture agreement.

## Local database evidence

Isolated stack apex-v52-release-gate, PostgreSQL 17 configuration, API 127.0.0.1:55321 and database 127.0.0.1:55322. Separate Docker container and workdir from the previous test stack.

| Check | Result |
| --- | --- |
| Legacy upgrade | Passed. Fixtures on the two-migration baseline included reversed duplicate invites, answered history, a primary-less roster, a shared build with synthetic private notes, a gear set, a plan and snapshots. All five migrations applied. The oldest open invite and answered history survived, the duplicate disappeared, the oldest hero became primary, and owned build and gear data remained readable. |
| Fresh install | Passed. Reset recreated only the disposable database, applied all seven files in order, and recorded all seven versions in its ledger. |
| Multi-account API suite | npm run test:db passed after the upgrade and after fresh install with independent owner, friend and unrelated accounts. The checks cover token redemption and revocation, redaction, direct read denial, duplicate invites, non-friend invite rejection, legal responses, answered invite delete denial, metadata writes, blocked direct primary edits/deletes, cross-owner primary denial, concurrent first inserts, successor promotion and owner gear-set reads. |
| RLS read sweep | Passed for all eleven tracked public tables under owner, unrelated account and anonymous roles in the SQL harness. Verified that accepted friends can read shared heroes, signed-in accounts still see the intentional profile/catalog directory, anonymous callers receive no rows or permission denial, and anonymous token RPC execution is denied. |
| Additional DML coverage | Fresh-install sweep checked owner updates and unrelated update/delete denial on five private Intelligence tables, anonymous delete denial, and rejection of an unrelated hero reference. Separate synthetic test **confirmed that cross-owner talent_build_id and gear_set_id references on plans are still accepted**. The test transaction rolled back. This does not demonstrate disclosure of the linked rows. |
| Scope limits | SQL role switching and local authenticated API checks complement each other. These are representative policy/operation tests across all tables rather than a Cartesian test of every column and operation. Production grants, role configuration and schema drift remain unverified. |

## Application and release artifact evidence

| Check | Result and boundary |
| --- | --- |
| Clean checkpoint install and CLI validation | npm ci installed the checkpoint lockfile in a Git archive export, with no dotenv files copied. Node 24.14.1 and npm 11.11.0. TypeScript no-emit passed. Vitest passed **209 tests across 42 files**. This reproduced the workflow’s core commands on Windows, not the hosted Ubuntu runner. |
| Repeat builds | Two local production builds passed. All **65 emitted client assets** matched by filename and SHA-256. Sorted client manifest SHA-256: **991958690c6f86840a7800c56a8a741ee2dd343d4c03d1853f97827925f72907**. The comparison covered .output/public/assets. It does not establish backend-bundle byte reproducibility, cross-platform identity or the Vercel artifact digest. |
| Authenticated compiled application | Headless Chrome at 390 px used the real compiled server at 127.0.0.1:8297 against the fresh disposable database. A synthetic account signed in through the UI, loaded its saved roster, navigated from Learning Room into Map Table with its hero, saw its seeded gear goal and gear-set note, and signed out to Welcome. No page error was observed through the gear read. Live game-provider credentials were absent. |
| Reported Gear Sets incident | Owner gear-set creation/read passed in the multi-account tests. The authenticated compiled app rendered the saved set and note. **The reported failure was not reproduced locally.** No separately identified authenticated remote staging environment was available, so the incident remains open. |
| Remote GitHub CI | Read-only workflow and run lookups across both configured GitHub remotes yielded no visible run for the checkpoint. The local CI file does not run the database matrix or upload a deployable artifact. A hosted run, required-check enforcement and deployment artifact promotion remain unverified. |

## Remaining security and operational risks

| Gate | Finding and condition to clear |
| --- | --- |
| Dependency advisories — release blocker | Clean locked install and npm audit reported six advisories overall. The production dependency view reported critical Vite and high Zod. Vite 8.1.5 is within the affected range of the network-exposed dev-server advisory, and this checkout sets server.host to true. This does not establish exposure in the deployed Nitro runtime. Zod 3.25.76 is flagged for validation resource exhaustion. Verify reachable paths and upgrade or mitigate and retest before release. [Vite advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) · [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| Account relations | Enforce owner-matching build and gear references in plans with a forward migration and add negative policy tests. Assess downstream effects on deletes and planning operations. |
| Privacy | Signed-in profile directory remains broad. Browser-local wishlist scoping remains open. Use an access contract limited to the required fields and a migration plan for saved browser data. |
| HTTP hardening and quotas | Audit findings on CSP/frame policy and public provider quotas are unresolved. Inventory scripts and origins first, validate the deployed edge policy, and establish timeout and quota budgets. V5.2 dungeon cutoff prevents new batches after its deadline; it does not cancel a batch already in flight. |
| App/database compatibility | Roster column/delete grants are revoked after migration. An older app using direct writes can fail after database cutover, even though its reads still work. The old sharing path also cannot redeem another owner’s token after direct-table policy removal. Use a coordinated compatibility window or temporarily hold writes. An app rollback requires a schema-compatible deployment. |
| Staging, CI and recovery | Remote staging auth, production ledger, remote CI for this snapshot, deployment integrity controls and restore drill are outstanding. No staging target was explicitly configured in this session. No production rollback or provider load testing was attempted. |

## Operator runbook for separately authorized release

### 1. Stage and verify

1. Resolve the release blockers above in a new reviewed candidate. Keep the checkpoint available for comparison. Record exact commit, lockfile SHA-256, runtime and CLI versions. Require a remote CI run for that commit and publish the build/manifest artifact. A job summary or an older passing workflow is insufficient evidence for the candidate. [GitHub workflow artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts)
2. Select an isolated staging Supabase project and confirm its app environment uses its own keys and URL. Query the actual production and staging ledgers **read-only**, using approved DBA access. Compare results with the table above. Review grants, constraints, pending versions, backups and any drift before authorizing a migration. Example query for a verified read-only session:

   ~~~sql
   begin read only;
   select version from supabase_migrations.schema_migrations order by version;
   commit;
   ~~~

3. Restore a sanitized representative baseline to staging and confirm the project ref independently of environment variable names. Preview pending migrations with the pinned Supabase CLI and the explicitly verified staging target. Use the v3 remote syntax below. Compare exact versions against the reviewed plan. Include the older preflight flag only when ledger review shows it pending behind an already applied migration. Ask a second operator to verify the target and recovery point before the real staging apply. [Supabase CLI target selection](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3) · [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-config)

   ~~~text
   supabase migration list --remote=<verified-staging-project-ref>
   supabase db push --remote=<verified-staging-project-ref> --dry-run
   supabase db push --remote=<verified-staging-project-ref>
   supabase migration list --remote=<verified-staging-project-ref>
   ~~~

4. In staging, use synthetic owner, unrelated and anonymous sessions for role tests. Exercise real cookies, share import and revocation, roster switching/removal, invitations, Learning deep links and Map Table. Specifically reproduce the incumbent Gear Sets issue or demonstrate owner create/read/update and exact Map Table display at the deployment target. Capture status, migration revision and sanitized error type without cookie or key values. The loopback test script remains loopback-only.
5. Verify the staging application deployment and CI artifact derive from the same commit and config contract. Keep development servers loopback-only while the advisory is unresolved. Record rollback candidate and run a test restore before signing the gate.

### 2. Production only after approval and all gates pass

1. Capture live Git/deployment identity, read-only ledger, restore point, expected pending versions, exact SQL checksums and a tested schema-compatible rollback application artifact. Schedule the roster/sharing write compatibility window and keep the affected write paths paused until the candidate is healthy.
2. With two-person confirmation, dry-run against the verified production ref and compare the pending list to staging. Stop on drift, missing backup evidence, unresolved advisories or missing CI. Only the authorized operator then applies the reviewed versions and rereads the ledger. Do not repair the ledger as a shortcut.

   ~~~text
   supabase migration list --remote=<verified-production-project-ref>
   supabase db push --remote=<verified-production-project-ref> --dry-run
   supabase db push --remote=<verified-production-project-ref>
   supabase migration list --remote=<verified-production-project-ref>
   ~~~

3. Use a production-target staged Vercel deployment with domain assignment held. Verify its exact candidate SHA, environment, approval records and health before assigning production traffic. Promotion of a Preview build can rebuild it, which changes artifact evidence. Keep production smoke read-only unless a separately approved synthetic write check is in the release plan. [Vercel promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
4. Resume writes only after the new app and database agree on roster and sharing behavior. Verify release SHA, public health, auth continuity, owned gear-set reads and error/latency trends. If health degrades, hold those writes and switch traffic to the tested schema-compatible rollback deployment. Preserve tightened RLS and use a separately reviewed forward repair for database problems. [Vercel rollback](https://vercel.com/docs/instant-rollback)

## Gate ownership and artifacts

Before changing the no-go decision, attach a real staging run, production read-only ledger diff, fixed or formally assessed advisory evidence, provider/security review, remote CI run and artifact digest, and restore/rollback sign-off. Local scratch evidence is under .tanstack/apex-release-gate. Logs that could carry disposable credentials should stay local.
