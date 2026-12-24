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
