import { authClient } from "./auth-client";

// The initiating tab owns navigation until the browser leaves this document.
// Other tabs should still refresh their personalized state on session changes.
let signingOut = false;
export function isSigningOut() {
  return signingOut;
}

export async function signOut(destination: string, cancelUpgrade = false) {
  if (signingOut) return;
  signingOut = true;
  try {
    // The upgrade cookie is scoped to /api/auth/upgrade and isn't sent to sign-out.
    const [session, upgrade] = await Promise.allSettled([
      authClient.signOut({ disableRedirect: true }),
      cancelUpgrade
        ? fetch("/api/auth/upgrade/cancel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
          })
        : Promise.resolve(null),
    ]);
    if (
      session.status === "rejected" ||
      session.value.error != null ||
      !session.value.data?.success
    )
      throw new Error("Sign-out failed");
    if (upgrade.status === "rejected" || (upgrade.value && !upgrade.value.ok))
      throw new Error("Cancellation failed");
    const check = await authClient.getSession({
      query: { disableCookieCache: true },
      fetchOptions: { cache: "no-store" },
    });
    if (check.error != null || check.data !== null)
      throw new Error("Session still active");
    window.location.replace(destination);
  } catch {
    signingOut = false;
    throw new Error("Couldn’t confirm sign-out. Please try again.");
  }
}
