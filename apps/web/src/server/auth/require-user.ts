import "server-only";

import { redirect } from "next/navigation";
import { auth } from "~/server/auth/session";
import { getLoginUrl } from "~/utils/login-redirect";

export async function requireUser(returnTo: string) {
  const session = await auth();

  if (!session?.user.id) {
    redirect(getLoginUrl(returnTo));
  }

  return session.user;
}
