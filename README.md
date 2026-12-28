# Forked Recipe Book

The Next.js app lives in `apps/web`. Shared design system components live in the `@forked/ui` workspace package under `packages/ui` and are imported through its component exports, such as `@forked/ui/button`. The app’s Tailwind configuration scans that package and supplies its design tokens. `pnpm dev`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` run the corresponding Turborepo tasks.

This is a [T3 Stack](https://create.t3.gg/) project bootstrapped with `create-t3-app`.

## Workspace setup

Run commands from the repository root with pnpm 8.15.5. When switching from the old layout, move any existing `.env`, `.env.local`, and `.env.dev` files into `apps/web/`, then run `pnpm install`. Next.js and Prisma resolve environment files from the app directory.

Run `pnpm dev` for the interactive Turbo task view. Use `pnpm dev --ui=stream` for plain logs. Run `pnpm prisma generate` or `pnpm prisma migrate dev` from the root. Prisma paths are relative to `apps/web`.

Vercel currently builds `apps/web/package.json` via the repository-root `vercel.json`. Leave the project Root Directory at the repository root while older branches still have the previous layout. Once all deployment branches use this workspace, remove the root builder configuration and set the Vercel Root Directory to `apps/web` with access to files outside it.

## Adding a protected page

1. Put the page under `apps/web/src/app/(protected)/`. The group keeps the public URL unchanged and wraps the page in the shared client `AuthGuard`, which reacts to session loss.
2. Add the path to `src/utils/protected-routes.ts` and use that constant in links and login callbacks. Mirror it in `src/middleware.ts` because Next.js requires literal matchers. Middleware redirects visitors without a session cookie. A cookie alone proves nothing about session validity.
3. Call `await requireUser(returnTo)` in the server page before loading private data. A server page can render a client form, as in `/recipe/create`. Keep authentication and ownership checks in protected tRPC procedures and other server entry points, which can be called directly.
4. Run `pnpm --filter web test`. The middleware tests compare static page paths, constants and matchers. For dynamic routes, extend the test with representative URLs and the corresponding Next.js matcher.

## Unit and component tests

Use Node 22.12+ on the 22.x line or Node 24 and run these commands from the workspace root. The tests run without app credentials, a database, or a running Next.js server.

| Command | Scope |
| --- | --- |
| `pnpm test` | Both packages through Turborepo |
| `pnpm test:web` | Web app only |
| `pnpm test:ui` | Design system only |
| `pnpm test:watch` | Watch both packages with Vitest |

Colocate tests with their source files. The shared `vitest.config.mts` runs `*.test.ts` in Node and `*.test.tsx` in jsdom. Component tests get jest-dom matchers and automatic cleanup through `tests/setup.ts`. Import test APIs from `vitest`. To focus on one file, run `pnpm test:watch combobox`.

## PostgreSQL integration tests

Start [Docker Desktop](https://docs.docker.com/desktop/) (Linux containers) or Docker Engine. Run the following from the workspace root.

```sh
docker info
pnpm test:integration
```

Use `pnpm test:all` for all suites. The regular `pnpm test` and `pnpm test:watch` commands stay Docker-free. Turbo always runs the integration task afresh.

Testcontainers starts one temporary PostgreSQL 16 instance on a random port, applies the checked-in Prisma migrations and removes the instance afterward. You don't need an app environment file, local seed data, or a running Next.js server. The first run downloads PostgreSQL and the Ryuk cleanup helper. If Docker is unreachable, start the engine and check `docker info` from the same terminal. If the image download fails, try `docker pull postgres:16` to check registry access. Use `docker ps` to see running containers.

Colocate `*.integration.test.ts` files with the web code. Call the tRPC router with an explicit session or guest context. These tests exercise middleware, validation and real database queries. HTTP, NextAuth sign-in and Next.js cache invalidation are outside their scope. Tests share a database and run sequentially. Each test creates its own records after the reset in `apps/web/tests/integration/setup.ts`. Include new independent tables in that reset.

Pull requests targeting `main` or `develop` run separate Quality and Integration jobs on GitHub-hosted Ubuntu runners. Docker Engine is preinstalled and no deployment secrets are needed.

## Local database

Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in the app settings. With the example database URLs, `pnpm local:db` starts a named local Prisma Postgres instance when needed. Keep that terminal open and run the app in a second terminal. The command can also reuse a running local PostgreSQL database configured in `.env.local`. It applies checked-in migrations, generates Prisma Client, and runs the type-checked seed.

The seed includes three recipes adapted from the development collection, a small ingredient catalog, categories, and the fake users `seed-riley` and `seed-jamie`. Their local test password is `forked-local`. Rerunning the seed preserves edits and user-added records.

The grouped ingredient schema needs a migration before normal startup or a preview build can use it. When preparing that migration, preserve the order and labels of any imported groups and place ungrouped lines in a default group. Move cooking details from legacy ingredient wording into prep notes where needed before dropping the wording.

To try the schema on a separate disposable local database while preparing a migration, point `.env.local` at that database and run:

```sh
pnpm --filter web exec dotenv -e .env.local -- pnpm exec prisma db push
pnpm local:seed
```

## What's next? How do I make an app with this?

We try to keep this project as simple as possible, so you can start with just the scaffolding we set up for you, and add additional things later when they become necessary.

If you are not familiar with the different technologies used in this project, please refer to the respective docs. If you still are in the wind, please join our [Discord](https://t3.gg/discord) and ask for help.

- [Next.js](https://nextjs.org)
- [Better Auth](https://www.better-auth.com)
- [Prisma](https://prisma.io)
- [Tailwind CSS](https://tailwindcss.com)
- [tRPC](https://trpc.io)

## Learn More

To learn more about the [T3 Stack](https://create.t3.gg/), take a look at the following resources:

- [Documentation](https://create.t3.gg/)
- [Learn the T3 Stack](https://create.t3.gg/en/faq#what-learning-resources-are-currently-available) — Check out these awesome tutorials

You can check out the [create-t3-app GitHub repository](https://github.com/t3-oss/create-t3-app) — your feedback and contributions are welcome!

## How do I deploy this?

Follow our deployment guides for [Vercel](https://create.t3.gg/en/deployment/vercel), [Netlify](https://create.t3.gg/en/deployment/netlify) and [Docker](https://create.t3.gg/en/deployment/docker) for more information.
