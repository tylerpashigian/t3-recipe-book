"use client";

import { useSession } from "~/lib/auth-client";

import {
  register,
  login,
  loginWithGoogle,
  resendVerification,
} from "~/service/auth-service";

export function useAuth() {
  const { data, isPending, error } = useSession();
  // Match the verified identity required by server/auth/config.ts.
  const session =
    !isPending && !error && data?.user.emailVerified ? data : null;
  return {
    session,
    user: session?.user ?? null,
    isPending,
    error,
    isAuthenticated: !!session,
    register,
    login,
    loginWithGoogle,
    resendVerification,
  };
}
