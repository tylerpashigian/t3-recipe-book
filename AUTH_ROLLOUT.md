# Forked authentication rollout

## Checkpoint 2 setup

Use the existing migration branch and the database copy prepared in [Checkpoint 1](BETTER_AUTH_CHECKPOINT.md). No new schema changes are required for this checkpoint. Do not reset or seed the copy again.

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
| `pnpm auth:migration-status --env production` | .env.production |

Append `--preflight` before schema deployment. Verify the printed environment and target. Review any flagged identities manually. Do not link accounts solely by email. Keep production credentials outside version control and remove local copies after use.

Before rollout, rehearse on a backup, verify the sender, Google callback, application origin, and rate limits behind the actual proxy. Better Auth’s default in-memory limits are per process. Configure shared throttling at the edge for multi-instance deployments. Apply the committed schema before switching traffic. Stop old registration writes at cutover. Watch delivery errors, successful sign-ins and remaining counts. If problems occur, pause upgrades and preserve converted accounts. After conversions, rollback requires a compatible app or forward fix. Never overwrite live data with the old snapshot.

## Retirement checklist

Keep these items until every environment reports zero remaining, active upgrades, awaiting codes and inconsistencies. Resolve dormant accounts with an explicit recovery policy, account for test fixtures, and inventory expired challenges. Verify the counts again after a full upgrade session lifetime and confirm there are no old writers.

- [ ] Remove /auth/upgrade, the /api/auth/upgrade/* plugin and registration, temporary cookie, challenge cleanup, legacy rate rules and upgrade-only toast/sessionStorage flag.
- [ ] Make login email-only. Remove the username fallback request, email-shaped username handling, “Email or username” labels, upgrade wording in the failed-login toast and username instructions on forgot password. Retain username display for historical authors.
- [ ] Remove the upgrade message from the React Email template and subject map. Retain verification and password recovery, session revocation and delivery monitoring.
- [ ] Replace the legacy seed users with verified credential fixtures before retiring the SHA-256 helper. Remove obsolete crypto dependencies only after checking remaining callers.
- [ ] Remove legacy password checks from session creation and recovery, keeping verified account checks. Review eligibility for required email and name constraints after inspecting actual data.
- [ ] Archive final aggregate counts. Remove the migration reporting script, both package commands, temporary environment instructions and preflight logic.
- [ ] Reconcile integration fixtures and tests. Retain coverage for public profile privacy, email login, reset, Google identity, callbacks and recipe ownership. Retire upgrade-only tests and checkpoint documentation.
- [ ] Use Prisma CLI to generate a separate contract migration after backup. Review AuthUpgrade, User.password, legacyVerifiedAt, VerificationToken and obsolete OAuth columns. Decide retention for legacyAuthMigratedAt. Preserve mapped columns used by Better Auth. Never edit migrations already applied. Commit generated SQL separately from reviewed adjustments.
- [ ] Remove leftover NextAuth environment secrets after the rollback window. Retire dormant sessions, secure old backups and remove any obsolete provider configuration. Keep the active Google callback.
