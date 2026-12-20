import { z } from "zod";
import { PrismaClient } from "@prisma/client";

import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { requireLocalDatabase } from "./local-database.cjs";

const { values } = parseArgs({
  options: {
    env: { type: "string", default: "local" },
    preflight: { type: "boolean" },
  },
});
const target = z.enum(["local", "development", "production"]).parse(values.env);
const file = {
  local: ".env.local",
  development: ".env.dev",
  production: ".env.production",
}[target];
const url = parse(readFileSync(file)).DATABASE_URL;
if (!url) throw new Error("Missing DATABASE_URL in " + file);
const address = target === "local" ? requireLocalDatabase(url) : new URL(url);
console.log(target, file, address.host, address.pathname);
const db = new PrismaClient({ datasourceUrl: url });
try {
  if (values.preflight) {
    // Use physical columns shared by both schemas. Never print user data.
    const rows = await db.$queryRaw`
      SELECT count(*)::int AS users,
        count(*) FILTER (WHERE password IS NOT NULL)::int AS legacy,
        count(*) FILTER (WHERE password IS NOT NULL AND (username IS NULL OR password !~ '^[a-f0-9]{64}$'))::int AS invalid_legacy,
        count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Account" a WHERE a."userId" = u.id AND a.provider = 'google'))::int AS google,
        count(*) FILTER (WHERE (password IS NOT NULL OR email IS NULL) AND EXISTS (SELECT 1 FROM "Account" a WHERE a."userId" = u.id AND a.provider = 'google'))::int AS review_google,
        count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "User" b WHERE b.id <> u.id AND lower(b.email) IN (lower(u.email), lower(u.username))))::int AS collisions
      FROM "User" u`;
    const summary = z.array(z.record(z.number())).parse(rows)[0];
    if (!summary) throw new Error("Missing preflight result");
    console.table([summary]);
    if (summary.invalid_legacy || summary.review_google || summary.collisions)
      process.exitCode = 1;
  } else {
    const users = await db.user.findMany({
      select: {
        legacyAuthMigratedAt: true,
        isEmailVerified: true,
        accounts: { select: { providerId: true } },
        upgrade: { select: { expiresAt: true, email: true } },
      },
    });
    const remaining = await db.user.count({
      where: { password: { not: null } },
    });
    const migrated = users.filter((u) => u.legacyAuthMigratedAt);
    const pending = users.filter(
      (u) => u.upgrade && u.upgrade.expiresAt > new Date(),
    );
    const inconsistent =
      migrated.filter(
        (u) =>
          !u.isEmailVerified ||
          !u.accounts.some((a) => a.providerId === "credential"),
      ).length +
      (await db.user.count({
        where: { legacyAuthMigratedAt: { not: null }, password: { not: null } },
      }));
    console.table([
      {
        users: users.length,
        google: users.filter((u) =>
          u.accounts.some((a) => a.providerId === "google"),
        ).length,
        migrated: migrated.length,
        remaining,
        activeUpgrades: pending.length,
        awaitingCode: pending.filter((u) => u.upgrade?.email).length,
        inconsistent,
      },
    ]);
    if (inconsistent) process.exitCode = 1;
  }
} finally {
  await db.$disconnect();
}
