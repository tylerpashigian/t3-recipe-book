# Forked authentication rollout

## Checkpoint 2 setup

For local testing, use a disposable copy of the pre-migration database. The only required migration for this branch is `20261219194604_expand_better_auth`. Do not reset or seed the copy again.

1. In [Resend Domains](https://resend.com/domains), reuse a verified sending domain or add a dedicated subdomain you control. Publish the DKIM and sending SPF/MX records Resend shows at your DNS provider. Keep existing inbound mail records intact. Check DMARC alignment and wait for verification.
2. Disable click tracking for the sending domain so verification and password reset URLs stay direct. Leave open tracking off. No inbound setup, webhooks or hosted templates are required.
3. In [API Keys](https://resend.com/api-keys), create a sending-only key restricted to this domain per environment. Store the local one in apps/web/.env.local. Use deployment secrets for hosted environments.
4. Set EMAIL_FROM to a sender on that exact domain, for example `Forked <accounts@mail.example.com>`. Set RESEND_API_KEY and confirm BETTER_AUTH_URL is the browser origin, including the port. Keep the existing Better Auth secret stable and check Google’s callback URL for each origin.
5. Run `pnpm install --frozen-lockfile` then `pnpm local`. The server sends real mail. Use a unique address you control. Seed addresses ending in .test cannot receive mail.

## Local acceptance

- From a protected recipe page, sign in with the remaining legacy username. Check the centered card, collision error, wrong code styling, resend countdown, browser refresh and the sign-out option. Use the latest emailed code in the original browser. Confirm the success toast, return destination, user ID, favorites and recipes. Sign in again using the email and old password.
- Register another address. Confirm access is gated until verification. Follow the emailed link and sign in. Test forgot password, expired or reused links, password mismatch and revocation of an existing session in another browser. Check Google login separately.
- Check Resend's email activity for delivery, bounces and suppression. An accepted request does not guarantee inbox delivery. Treat delivery logs as sensitive. Do not paste codes, reset links or API keys into issues.

## Reporting and deployment

Run from the repository root. The report selects DATABASE_URL from the named file under apps/web, ignoring shell overrides. Use read-only credentials for shared environments. Local requires a loopback URL.

| Command | File |
| --- | --- |
| `pnpm auth:migration-status` | .env.local |
| `pnpm auth:migration-status --env development` | .env.dev |
| `pnpm auth:migration-status --env production` | .env |

Append `--preflight` before schema deployment. Verify the printed environment and target. Review any flagged identities manually. Do not link accounts solely by email. Keep credentials outside version control and remove local copies after use.

Before rollout, rehearse on a backup, verify the sender, Google callback, application origin, and rate limits behind the actual proxy. Better Auth tracks limits in memory per server instance. Counters reset on restart and are independent across Vercel instances. Verify the proxy supplies a trusted client IP. Use edge throttling if you need a shared limit. Apply the committed schema before switching traffic. Stop old registration writes at cutover. Watch delivery errors, successful sign-ins and remaining counts. If problems occur, pause upgrades and preserve converted accounts. After conversions, rollback requires a compatible app or forward fix. Never overwrite live data with the old snapshot.

### Deployment order

1. Back up the target, confirm preflight results, and validate the database host and migration history. Use the reviewed commit and a migration connection for this step. Never run deploy with the reporting credential.
2. Before merging into develop, apply the auth migration to development using `pnpm prisma migrate deploy` with the intended DATABASE_URL exported in an isolated shell. Confirm `pnpm prisma migrate status` is clean. The production workflow does not migrate develop. A preview targeting an unmigrated database will fail its build check until redeployed.
3. Merge and test https://dev.forkedrecipes.io. Confirm old sessions are rejected, Google returns the original identity, and email links stay on dev. Verify a real upgrade, logout, password reset and migration report.
4. Before promotion to main, repeat the backup, preflight and additive migration steps for production. The main-only GitHub workflow runs independently of Vercel and should find no pending changes. The web build runs a read-only Prisma status check on Vercel. If it sees pending or failed migrations, resolve the database state first, then redeploy. Keep the package build command enabled in Vercel.
5. Validate https://forkedrecipes.io and monitor auth errors, rate limits, delivery failures and migration counts. Expired challenges are rejected immediately, deleted on access, and swept during later upgrades and session creation. With no traffic, expired rows may remain until the next sweep.

## Retirement checklist

Keep these items until every environment reports zero remaining, active upgrades, awaiting codes and inconsistencies. Resolve dormant accounts with an explicit recovery policy, account for test fixtures, and inventory expired challenges. Verify the counts again after a full upgrade session lifetime and confirm there are no old writers.

- [ ] Remove the temporary upgrade warning from the sign-out retry screen. Remove /auth/upgrade and its forms, `UPGRADE_RESEND_COOLDOWN_MS` in `constants/auth.ts`, `hooks/data/account-upgrade.ts`, `service/account-upgrade-service.ts`, the /api/auth/upgrade/* plugin and registration, temporary cookie, challenge cleanup, legacy rate rules and the upgrade cancellation request in `service/auth-service.ts`.
- [ ] Remove the `forked-upgraded` sessionStorage flag and upgrade toast. Move the one-time email verification toast and its regression test to the login page, preserving the return URL when clearing `verified=1`.
- [ ] Remove `AuthToastHandler.tsx`, its old test file and its mount in the root layout. Keep `ToastWrapper` as the shared toaster.
- [ ] Make login email-only. Remove the username fallback request, email-shaped username handling, “Email or username” labels, upgrade wording in the failed-login toast and username instructions on forgot password. Retain username display for historical authors.
- [ ] Remove the upgrade message from the React Email template and subject map. Retain verification, its signed-in account chooser, password recovery, auth rate limits, session revocation and delivery monitoring.
- [ ] Replace the legacy seed users with verified credential fixtures before retiring the SHA-256 helper. Remove obsolete crypto dependencies only after checking remaining callers.
- [ ] Remove legacy password checks from session creation and recovery, keeping verified account checks. Review eligibility for required email and name constraints after inspecting actual data.
- [ ] Archive final aggregate counts. Remove the migration reporting script, both package commands, temporary environment instructions and preflight logic.
- [ ] Reconcile integration fixtures and tests. Retain coverage for public profile privacy, email login, reset, Google identity, callbacks and recipe ownership. Retire upgrade-only tests.
- [ ] Use Prisma CLI to generate a separate contract migration after backup. Review AuthUpgrade, User.password, legacyVerifiedAt, VerificationToken and obsolete OAuth columns. Decide retention for legacyAuthMigratedAt. Preserve mapped columns used by Better Auth. Never edit migrations already applied. Commit generated SQL separately from reviewed adjustments.
- [ ] Remove leftover NextAuth environment secrets after the rollback window. Retire dormant sessions, secure old backups and remove any obsolete provider configuration. Keep the active Google callback.

## Vercel dashboard

In Project Settings → Environment Variables, configure each environment independently. Redeploy after changes. Use a separate database, a fresh stable secret (at least 32 characters), and a sending-only Resend key for Preview. Keep the same secret across redeployments of a given environment.

| Key | Production | Preview |
| --- | --- | --- |
| BETTER_AUTH_URL | `https://forkedrecipes.io` | Set `https://dev.forkedrecipes.io` only on develop. Leave unset on other previews |
| BETTER_AUTH_SECRET | Production secret | Separate preview secret |
| RESEND_API_KEY | Production key | Preview key |
| EMAIL_FROM | Verified sender such as Forked <accounts@mail.example.com> | Sender authorized for the preview key |
| GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET | Production OAuth client | Prefer a test OAuth client |
| DATABASE_URL and OPENAI_API_KEY | Existing production values | Isolated preview values |

Enable Vercel system environment variables. For Preview, Forked uses only the exact VERCEL_URL and VERCEL_BRANCH_URL hosts over HTTPS. Do not set BETTER_AUTH_URL for All Environments or paste a shell expression into the dashboard. For a custom staging domain, override BETTER_AUTH_URL for that branch and use that canonical origin consistently. The NextAuth URL variables are no longer read by Forked. POSTGRES_SHADOW_URL is for local migration development, not authentication.

Google requires an exact authorized redirect URI. Register `https://forkedrecipes.io/api/auth/callback/google`, `https://dev.forkedrecipes.io/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google` on the corresponding clients. Start and finish sign-in on the registered host. Deployment-specific email links work without registering those hosts with Google. Vercel Deployment Protection still applies. Use an authorized browser and avoid changing preview deployments while testing email flows.

## Session checks

- Request verification for a new address, then open the link in a browser authenticated as another account. The verification page must name the active account and offer to continue or switch without changing identity automatically.
- Sign out and switch. Check that the next session read is empty before the browser returns to login. Open another fresh verification link while signed out and check for a direct redirect to login with one success toast and no new session.
- Test an expired or invalid link and request another through the resend form on the sign-in page. Keep the verified page and session tests after retiring legacy upgrades.

- Leave display name blank during signup and confirm public attribution is Anonymous. Verify a custom nickname and Google attribution separately.
- Simulate a rejected verification delivery and retry through Resend verification email on the login page. Check sanitized server logs and Resend delivery status.
- Browser session reads request a POST renewal after 24 hours. Confirm the cookie and database expiration advance together and that expired sessions stay signed out.
