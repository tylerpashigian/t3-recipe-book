import { type Prisma, type PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";

const monthlySaveLimit = 20;
const previewsPerMinute = 3;
const modelCallsPerDay = 1000;
const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;

function getMonth(now: Date) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  return {
    monthStart: new Date(Date.UTC(year, month, 1)),
    resetsAt: new Date(Date.UTC(year, month + 1, 1)),
  };
}

export async function getRecipeImportUsage(db: PrismaClient, userId: string) {
  const { monthStart, resetsAt } = getMonth(new Date());
  const usage = await db.recipeImportUsage.findUnique({
    where: { userId_monthStart: { userId, monthStart } },
    select: { savedCount: true },
  });
  return {
    limit: monthlySaveLimit,
    remaining: Math.max(0, monthlySaveLimit - (usage?.savedCount ?? 0)),
    resetsAt,
  };
}

export async function issueRecipeImportReceipt(
  db: PrismaClient,
  userId: string,
) {
  const receipt = await db.recipeImportReceipt.create({
    data: { userId, expiresAt: new Date(Date.now() + dayMs) },
    select: { id: true },
  });
  return receipt.id;
}

export async function consumeRecipeImportReceipt(
  tx: Prisma.TransactionClient,
  userId: string,
  receiptId: string,
) {
  const now = new Date();
  const receipt = await tx.recipeImportReceipt.updateMany({
    where: { id: receiptId, userId, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (!receipt.count) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "This import preview has expired or already been saved. Import the recipe again to get a new preview.",
    });
  }

  const { monthStart } = getMonth(now);
  const monthKey = monthStart.toISOString().slice(0, 10);
  // Postgres checks the cap while locking the counter row, including its first insert.
  const changed = await tx.$executeRaw`
    INSERT INTO "RecipeImportUsage" ("userId", "monthStart", "savedCount")
    VALUES (${userId}, ${monthKey}::date, 1)
    ON CONFLICT ("userId", "monthStart") DO UPDATE
    SET "savedCount" = "RecipeImportUsage"."savedCount" + 1
    WHERE "RecipeImportUsage"."savedCount" < ${monthlySaveLimit}
  `;
  if (!changed) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "You’ve used all your imported recipe saves for this month.",
    });
  }
}

async function takeRateLimitSlot(
  db: PrismaClient,
  key: string,
  durationMs: number,
  limit: number,
  message: string,
) {
  const windowStart = new Date(Math.floor(Date.now() / durationMs) * durationMs)
    .toISOString()
    .slice(0, -1);
  const changed = await db.$executeRaw`
    INSERT INTO "RecipeImportRateLimit" ("key", "windowStart", "attempts")
    VALUES (${key}, ${windowStart}::timestamp, 1)
    ON CONFLICT ("key") DO UPDATE
    SET "attempts" = CASE
      WHEN "RecipeImportRateLimit"."windowStart" = EXCLUDED."windowStart"
        THEN "RecipeImportRateLimit"."attempts" + 1
      ELSE 1
    END,
    "windowStart" = EXCLUDED."windowStart"
    WHERE "RecipeImportRateLimit"."windowStart" < EXCLUDED."windowStart"
      OR ("RecipeImportRateLimit"."windowStart" = EXCLUDED."windowStart"
        AND "RecipeImportRateLimit"."attempts" < ${limit})
  `;
  if (!changed) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message });
}

export async function limitRecipeImportPreview(
  db: PrismaClient,
  userId: string,
) {
  await takeRateLimitSlot(
    db,
    `preview:${userId}`,
    minuteMs,
    previewsPerMinute,
    "Too many recipe import previews. Wait a minute and try again.",
  );
}

export async function limitRecipeImportModelCall(db: PrismaClient) {
  await takeRateLimitSlot(
    db,
    "model",
    dayMs,
    modelCallsPerDay,
    "Forked has reached its daily recipe import preview limit. Try again tomorrow.",
  );
}
