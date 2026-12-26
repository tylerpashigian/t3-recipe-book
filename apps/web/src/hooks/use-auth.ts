"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useSession } from "~/lib/auth-client";

import {
  register,
  requestPasswordReset,
  resetPassword,
  login,
  loginWithGoogle,
  resendVerification,
  signOut as signOutSession,
} from "~/service/auth-service";

export function useAuth() {
  const { data, isPending, error } = useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);
  async function signOut(destination: string) {
    setIsSigningOut(true);
    try {
      await signOutSession(destination);
    } catch (cause) {
      setIsSigningOut(false);
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Unable to sign out. Please try again.",
      );
    }
  }

  // Match the verified identity required by server/auth/session.ts.
  const session =
    !isPending && !error && data?.user.emailVerified ? data : null;
  return {
    session,
    user: session?.user ?? null,
    isPending,
    error,
    isAuthenticated: !!session,
    register,
    requestPasswordReset,
    resetPassword,
    login,
    loginWithGoogle,
    resendVerification,
    signOut,
    isSigningOut,
  };
}
