import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "~/env.mjs";
import { prisma } from "~/server/db";
import { legacyUpgrade } from "./upgrade";

export const betterAuthServer = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
    transaction: true,
  }),
  user: { fields: { emailVerified: "isEmailVerified" } },
  account: { accountLinking: { enabled: false } },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    disableSignUp: process.env.NODE_ENV === "production",
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    sendVerificationEmail: ({ url }) => {
      if (process.env.NODE_ENV === "production")
        throw new Error("Email delivery not configured");
      console.info("Local verification link", url);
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
    customRules: { "/upgrade/*": { window: 60, max: 10 } },
  },
  plugins: [legacyUpgrade],
});
