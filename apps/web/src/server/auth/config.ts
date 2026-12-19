import "server-only";
import { headers } from "next/headers";
import { betterAuthServer } from "./server";

export { betterAuthServer };

export async function auth() {
  const result = await betterAuthServer.api.getSession({
    headers: await headers(),
  });
  if (!result?.user.emailVerified) return null;
  return {
    user: { id: result.user.id },
    expires: result.session.expiresAt.toISOString(),
  };
}
