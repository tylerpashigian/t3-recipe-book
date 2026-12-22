import "server-only";
import { safeReturnPath } from "~/utils/login-redirect";
import { after } from "next/server";
import { sendAuthEmail } from "~/server/email/send";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "~/env.mjs";
import { prisma } from "~/server/db";
import { legacyUpgrade } from "./upgrade";

export const betterAuthServer = betterAuth({
  baseURL:
    process.env.VERCEL_ENV === "preview" &&
    !process.env.BETTER_AUTH_URL &&
    process.env.VERCEL_URL
      ? {
          allowedHosts: [
            process.env.VERCEL_URL,
            ...(process.env.VERCEL_BRANCH_URL
              ? [process.env.VERCEL_BRANCH_URL]
              : []),
          ],
          protocol: "https",
        }
      : env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
    transaction: true,
  }),
  // Server reads cannot reliably forward Set-Cookie. Let the browser refresh via POST.
  session: {
    expiresIn: 7 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
    deferSessionRefresh: true,
  },
  user: { fields: { emailVerified: "isEmailVerified" } },
  account: { accountLinking: { enabled: false } },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url }) => {
      // Don't reveal account eligibility or provider latency in the response.
      const deliver = async () => {
        const eligible = await prisma.user.findFirst({
          where: {
            id: user.id,
            email: user.email,
            password: null,
            isEmailVerified: true,
            accounts: {
              some: { providerId: "credential", password: { not: null } },
            },
          },
          select: { id: true },
        });
        if (eligible) await sendAuthEmail(user.email, { kind: "reset", url });
      };
      if (process.env.NODE_ENV === "test") await deliver();
      else after(deliver);
    },
  },
  emailVerification: {
    autoSignInAfterVerification: false,
    sendOnSignUp: true,
    sendOnSignIn: true,
    expiresIn: 3600,
    sendVerificationEmail: ({ user, url }) => {
      // Sign-in retries also send verification mail. Keep their original destination
      // for the next sign-in without changing the successful login redirect.
      const link = new URL(url);
      const next = safeReturnPath(
        link.searchParams.get("callbackURL"),
        link.origin,
      );
      const params = new URLSearchParams({ result: "verified" });
      if (next !== "/") params.set("callbackUrl", next);
      link.searchParams.set(
        "callbackURL",
        "/auth/verified?" + params.toString(),
      );
      // Keep provider latency and delivery failures out of public responses.
      const deliver = async () => {
        try {
          await sendAuthEmail(user.email, { kind: "verify", url: link.href });
        } catch {
          // sendAuthEmail logs a sanitized delivery failure.
        }
      };
      if (process.env.NODE_ENV === "test") return deliver();
      after(deliver);
      return Promise.resolve();
    },
  },
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async ({ userId }) => {
          // Sweep abandoned upgrades even after legacy logins stop.
          await prisma.authUpgrade.deleteMany({
            where: { expiresAt: { lte: new Date() } },
          });
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { password: true, isEmailVerified: true },
          });
          if (!user?.isEmailVerified || user.password !== null) return false;
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    customRules: {
      "/upgrade/*": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
    },
  },
  plugins: [legacyUpgrade],
});
