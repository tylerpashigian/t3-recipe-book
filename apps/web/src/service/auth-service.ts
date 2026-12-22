import { getDisplayName } from "~/utils/display-name";
import { authClient } from "~/lib/auth-client";

export type RegistrationResult = "accepted" | "invalid" | "unavailable";

export async function register({
  name,
  email,
  password,
}: {
  name?: string;
  email: string;
  password: string;
}): Promise<RegistrationResult> {
  try {
    const { error } = await authClient.signUp.email({
      email,
      name: getDisplayName({ name }),
      password,
      callbackURL: "/auth/verified",
    });
    if (!error) return "accepted";
    return error.status >= 400 && error.status < 500
      ? "invalid"
      : "unavailable";
  } catch {
    // The server may have created the account before the connection failed.
    return "unavailable";
  }
}

export async function login({
  username,
  password,
  callbackURL,
}: {
  username: string;
  password: string;
  callbackURL: string;
}) {
  try {
    if (username.includes("@")) {
      const { error } = await authClient.signIn.email({
        email: username.trim(),
        password,
        callbackURL,
      });
      if (!error) return "signed-in";
      if (error.code === "EMAIL_NOT_VERIFIED") return "unverified";
      if (error.status >= 500) return "unavailable";
      if (error.status === 429) return "rate-limited";
    }
    // Email-shaped legacy usernames must still work.
    const response = await fetch("/api/auth/upgrade/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (response.status === 429) return "rate-limited";
    if (response.status >= 500) return "unavailable";
    return response.ok ? "upgrade" : "invalid";
  } catch {
    return "unavailable";
  }
}

export async function loginWithGoogle(callbackURL: string) {
  try {
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function resendVerification(email: string, callbackURL: string) {
  try {
    const { error } = await authClient.sendVerificationEmail({
      email: email.trim(),
      callbackURL,
    });
    if (!error) return "accepted";
    return error.status === 429 ? "rate-limited" : "unavailable";
  } catch {
    return "unavailable";
  }
}

// The initiating tab owns navigation until the browser leaves this document.
// Other tabs should still refresh their personalized state on session changes.
let signingOut = false;
export function isSigningOut() {
  return signingOut;
}

export async function signOut(destination: string) {
  if (signingOut) return;
  signingOut = true;
  try {
    // The upgrade cookie is scoped to /api/auth/upgrade and isn't sent to sign-out.
    const [session, upgrade] = await Promise.allSettled([
      authClient.signOut({ disableRedirect: true }),
      fetch("/api/auth/upgrade/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    ]);
    // A failed request can still have cleared the cookie. Check independently
    // and never leave the old document mounted when the session is gone.
    const check = await authClient
      .getSession({
        query: { disableCookieCache: true },
        fetchOptions: { cache: "no-store" },
      })
      .catch(() => null);
    if (check?.data) throw new Error("Session still active");
    const revoked =
      session.status === "fulfilled" &&
      !session.value.error &&
      session.value.data?.success;
    const cancelled = upgrade.status === "fulfilled" && upgrade.value.ok;
    if (
      !revoked ||
      !check ||
      check.error != null ||
      check.data !== null ||
      !cancelled
    ) {
      window.location.replace("/auth/login?signOut=retry");
      return;
    }
    window.location.replace(destination);
  } catch {
    signingOut = false;
    throw new Error("Couldn’t confirm sign-out. Please try again.");
  }
}

export async function requestPasswordReset(email: string) {
  try {
    const { error } = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: "/auth/reset-password",
    });
    return error ? "unavailable" : "accepted";
  } catch {
    return "offline";
  }
}

export async function resetPassword(token: string, newPassword: string) {
  try {
    const { error } = await authClient.resetPassword({ token, newPassword });
    if (error?.code === "INVALID_TOKEN") return "invalid";
    return error ? "unavailable" : "accepted";
  } catch {
    return "offline";
  }
}
