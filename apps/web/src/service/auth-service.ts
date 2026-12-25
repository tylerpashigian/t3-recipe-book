import { authClient } from "~/lib/auth-client";

export type RegistrationResult =
  | "verification-sent"
  | "invalid"
  | "unavailable";

export async function register({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<RegistrationResult> {
  try {
    const { error } = await authClient.signUp.email({
      email,
      name: email.split("@")[0]!,
      password,
      callbackURL: "/auth/verified",
    });
    if (!error) return "verification-sent";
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
