# Better Auth local rehearsal
> Historical instructions for checkpoint 1 only. For the current branch use [Checkpoint 2](AUTH_ROLLOUT.md). Codes and links now arrive by email.

Use this branch only on a private development machine. Local verification codes and links are printed in the server terminal. Production builds disable legacy upgrades and new password registration until real delivery is configured. Do not deploy this checkpoint.

## Prepare a disposable copy

Use Node 22, pnpm 8.15.5, and PostgreSQL tools matching your local server. Stop the old app. Keep the original database intact. In a fresh shell, confirm that the source URL is local and supply a new empty database on the same local PostgreSQL server. Use direct PostgreSQL URLs with no Prisma-only query parameters. Keep dumps outside the repository.

```sh
git switch feature/better-auth-migration
pnpm install --frozen-lockfile
umask 077
backup="$(mktemp -d)/before-better-auth.dump"
pg_dump --format=custom --file="$backup" "$LOCAL_SOURCE_URL"
pg_restore --list "$backup" | head
pg_restore --exit-on-error --no-owner --no-privileges --dbname="$LOCAL_COPY_URL" "$backup"
```

Set DATABASE_URL in apps/web/.env.local to the copy. Remove conflicting exported values from the shell. Keep your existing Google and app settings. Add BETTER_AUTH_URL=http://localhost:3000 and set BETTER_AUTH_SECRET to the output of `openssl rand -base64 32`. Register http://localhost:3000/api/auth/callback/google in Google OAuth. Do not run local:db for this rehearsal because it also migrates and seeds.

```sh
pnpm --filter web exec dotenv -e .env.local -- prisma migrate status
pnpm auth:migration-status --preflight
```

The status command can exit nonzero for pending migrations. Confirm that the displayed host and database are the copy, the historical migrations match, and only expand_better_auth is pending. Stop for missing history, failed migrations, invalid legacy credentials, mixed Google and password accounts, missing Google email, or collisions. Review manually without merging users. Do not reset or baseline an existing database to make the check pass.

```sh
pnpm --filter web exec dotenv -e .env.local -- prisma migrate deploy
pnpm auth:migration-status
pnpm local
```

## Acceptance checks

- Open a previously authenticated browser. NextAuth cookies should grant no access. Public recipes should load. Opening /recipe/create should lead to sign-in.
- Sign in with an existing Google identity. Confirm the profile URL, recipes and favorites still match. Refresh and sign out.
- Start at /recipe/create and sign in with an old username and password. An incorrect password should give a generic error. A correct one should open /auth/upgrade. Before verifying, try /recipe/create in another tab. It must still require sign-in.
- Try an address belonging to another account. It must not link. Use a fresh address and enter the eight-digit code from the server terminal. Refreshing the upgrade page should retain the pending address. Test a wrong code, cancellation and resend. Codes can be replaced after one minute. Five wrong attempts or 15 minutes require signing in again.
- Verify and check the return to /recipe/create. Check the original profile ID, authorship, import usage and favorites. Test editing your own recipe, then sign out and sign back in with email and the same password. The old username alone should no longer work.
- Run `pnpm auth:migration-status` again. Remaining should decrease by one and migrated should increase by one. Investigate any inconsistencies. The command prints aggregate counts only.
- Register a fresh email. Before verification, sign-in should fail. Open the verification link printed in the server terminal and sign in.

## Rollback and next steps

Stop the app and switch back to develop with the untouched original database and prior environment. Never reconnect NextAuth to a converted copy expecting old passwords to work. A successful upgrade removes the old hash. Rehearse again with a fresh restore. Protect or delete the local dump and copy once testing is complete.

Before rollout, implement Resend delivery and recovery, review shared rate limiting, and plan recovery for dormant users. A production rollback after conversion must preserve new writes and credentials. Do not restore an old snapshot over live data.
