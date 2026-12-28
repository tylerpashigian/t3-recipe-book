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
  const {
    data,
    isPending,
    isRefetching,
    error,
    refetch: refetchSession,
  } = useSession();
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

  // Better Auth retains the last session on network failures. A 401 revokes it.
  const unauthorized = error?.status === 401;
  const session =
    !isPending && !unauthorized && data?.user.emailVerified ? data : null;
  return {
    session,
    user: session?.user ?? null,
    isPending,
    isRefetching,
    error: unauthorized ? null : error,
    isAuthenticated: !!session,
    refetchSession,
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
