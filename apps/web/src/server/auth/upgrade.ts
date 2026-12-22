import { UPGRADE_RESEND_COOLDOWN_MS } from "~/constants/auth";
import { publicNamePart } from "~/utils/display-name";
import "server-only";
import { sendAuthEmail } from "~/server/email/send";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { createAuthEndpoint, APIError } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod/v4";
import { prisma } from "~/server/db";
import { hashPassword as legacyHash } from "~/utils/conversions";

const cookie = "forked-upgrade";
const lifetime = 900;
const options = {
  httpOnly: true,
  sameSite: "lax",
  path: "/api/auth/upgrade",
  secure: process.env.NODE_ENV === "production",
} as const;
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const codeHash = (token: string, code: string) =>
  createHmac("sha256", token).update(code).digest("hex");
const expired = () =>
  new APIError("UNAUTHORIZED", { message: "Sign in again to continue." });
const unavailable = () =>
  new APIError("CONFLICT", {
    message: "Unable to use this address. Try another or contact support.",
  });

async function pending(token: string | null | undefined) {
  if (!token) throw expired();
  const row = await prisma.authUpgrade.findUnique({
    where: { tokenHash: digest(token) },
  });
  if (!row) throw expired();
  if (row.expiresAt <= new Date() || row.attempts >= 5) {
    await prisma.authUpgrade.deleteMany({
      where: { tokenHash: row.tokenHash },
    });
    throw expired();
  }
  return row;
}

export const legacyUpgrade = {
  id: "legacy-upgrade",
  endpoints: {
    startUpgrade: createAuthEndpoint(
      "/upgrade/start",
      {
        method: "POST",
        body: z.object({
          username: z.string().min(1),
          password: z.string().min(1),
        }),
      },
      async (ctx) => {
        const { username, password } = ctx.body;
        const user = await prisma.user.findUnique({
          where: { username },
          select: { id: true, password: true, legacyAuthMigratedAt: true },
        });
        const valid = timingSafeEqual(
          Buffer.from(legacyHash(password), "hex"),
          Buffer.from(user?.password ?? "0".repeat(64), "hex"),
        );
        if (!valid || !user?.password || user.legacyAuthMigratedAt)
          throw expired();
        const token = randomBytes(32).toString("hex");
        const data = {
          tokenHash: digest(token),
          passwordHash: await ctx.context.password.hash(password),
          expiresAt: new Date(Date.now() + lifetime * 1000),
        };
        await prisma.authUpgrade.deleteMany({
          where: { expiresAt: { lte: new Date() } },
        });
        await prisma.authUpgrade.upsert({
          where: { userId: user.id },
          create: { userId: user.id, ...data },
          update: {
            ...data,
            email: null,
            codeHash: null,
            sentAt: null,
            attempts: 0,
          },
        });
        ctx.setCookie(cookie, token, { ...options, maxAge: lifetime });
        return ctx.json({ upgrade: true });
      },
    ),
    upgradeStatus: createAuthEndpoint(
      "/upgrade/status",
      { method: "GET" },
      async (ctx) => {
        const row = await pending(ctx.getCookie(cookie));
        return ctx.json({ email: row.email, sentAt: row.sentAt });
      },
    ),
    cancelUpgrade: createAuthEndpoint(
      "/upgrade/cancel",
      { method: "POST" },
      async (ctx) => {
        await prisma.authUpgrade.deleteMany({
          where: { tokenHash: digest(ctx.getCookie(cookie) ?? "") },
        });
        ctx.setCookie(cookie, "", { ...options, maxAge: 0 });
        return ctx.json({ ok: true });
      },
    ),
    sendUpgrade: createAuthEndpoint(
      "/upgrade/send",
      {
        method: "POST",
        body: z.object({ email: z.string().trim().email().max(254) }),
      },
      async (ctx) => {
        const token = ctx.getCookie(cookie) ?? "";
        const previous = await pending(token);
        const { tokenHash, userId } = previous;
        const email = ctx.body.email.toLowerCase();
        const used = await prisma.user.findFirst({
          where: {
            email: { equals: email, mode: "insensitive" },
            id: { not: userId },
          },
          select: { id: true },
        });
        if (used) throw unavailable();
        const code = randomInt(10000000, 100000000).toString();
        const sentAt = new Date();
        const sent = await prisma.authUpgrade.updateMany({
          where: {
            tokenHash,
            OR: [
              { sentAt: null },
              {
                sentAt: {
                  lte: new Date(sentAt.getTime() - UPGRADE_RESEND_COOLDOWN_MS),
                },
              },
            ],
          },
          data: { email, codeHash: codeHash(token, code), sentAt },
        });
        if (!sent.count)
          throw new APIError("TOO_MANY_REQUESTS", {
            message: "Wait a minute before requesting another code.",
          });
        try {
          await sendAuthEmail(email, { kind: "upgrade", code });
        } catch {
          // Keep the last successfully delivered code usable on resend failure.
          await prisma.authUpgrade.updateMany({
            where: { tokenHash, codeHash: codeHash(token, code) },
            data: {
              email: previous.email,
              codeHash: previous.codeHash,
              sentAt: previous.sentAt,
            },
          });
          throw new APIError("SERVICE_UNAVAILABLE", {
            message: "Unable to send the code. Please try again.",
          });
        }
        return ctx.json({ email, sentAt });
      },
    ),
    confirmUpgrade: createAuthEndpoint(
      "/upgrade/confirm",
      { method: "POST", body: z.object({ code: z.string().regex(/^\d{8}$/) }) },
      async (ctx) => {
        const token = ctx.getCookie(cookie) ?? "";
        const row = await pending(token);
        const { tokenHash, userId, email, passwordHash } = row;
        if (!email || !row.codeHash) throw expired();
        if (
          !timingSafeEqual(
            Buffer.from(row.codeHash),
            Buffer.from(codeHash(token, ctx.body.code)),
          )
        ) {
          await prisma.authUpgrade.updateMany({
            where: { tokenHash },
            data: { attempts: { increment: 1 } },
          });
          throw new APIError("BAD_REQUEST", {
            message: "Invalid verification code.",
          });
        }
        // Claim the challenge once. A failed account write rolls the claim back.
        await prisma
          .$transaction(async (tx) => {
            const claimed = await tx.authUpgrade.deleteMany({
              where: {
                tokenHash,
                codeHash: row.codeHash,
                attempts: { lt: 5 },
                expiresAt: { gt: new Date() },
              },
            });
            if (!claimed.count) throw expired();
            const existing = await tx.user.findFirst({
              where: {
                email: { equals: email, mode: "insensitive" },
                id: { not: userId },
              },
              select: { id: true },
            });
            if (existing) throw unavailable();
            const user = await tx.user.findUniqueOrThrow({
              where: { id: userId },
            });
            if (!user.password || user.legacyAuthMigratedAt) throw expired();
            await tx.user.update({
              where: {
                id: userId,
                password: user.password,
                legacyAuthMigratedAt: null,
              },
              data: {
                name:
                  publicNamePart(user.name) ?? publicNamePart(user.username),
                email,
                isEmailVerified: true,
                password: null,
                legacyAuthMigratedAt: new Date(),
                accounts: {
                  create: {
                    providerId: "credential",
                    accountId: userId,
                    type: "credentials",
                    password: passwordHash,
                  },
                },
              },
            });
          })
          .catch((error: unknown) => {
            if (
              error &&
              typeof error === "object" &&
              "code" in error &&
              error.code === "P2002"
            )
              throw unavailable();
            throw error;
          });
        const user = await ctx.context.internalAdapter.findUserById(userId);
        if (!user) throw expired();
        const session = await ctx.context.internalAdapter.createSession(userId);
        await setSessionCookie(ctx, { user, session });
        ctx.setCookie(cookie, "", { ...options, maxAge: 0 });
        return ctx.json({ ok: true });
      },
    ),
  },
};
