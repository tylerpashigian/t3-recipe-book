"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@forked/ui/button";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { authClient } from "~/lib/auth-client";

export default function PasswordRecovery({ token }: { token?: string }) {
  const reset = token !== undefined;
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [invalid, setInvalid] = useState(token === "");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (token) {
        const newPassword = String(fields.get("password"));
        if (newPassword !== fields.get("confirm"))
          return setError("The passwords don’t match.");
        const result = await authClient.resetPassword({ token, newPassword });
        if (result.error?.code === "INVALID_TOKEN") return setInvalid(true);
        if (result.error)
          return setError("Unable to reset your password. Please try again.");
      } else {
        const result = await authClient.requestPasswordReset({
          email: String(fields.get("email")).trim(),
          redirectTo: "/auth/reset-password",
        });
        if (result.error)
          return setError(
            "Unable to request a link. Wait a minute and try again.",
          );
      }
      setDone(true);
    } catch {
      setError("Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh mx-auto flex max-w-md flex-col justify-center px-6 py-10">
      <Card variant="raised">
        <CardHeader>
          <CardTitle>
            {done
              ? reset
                ? "Password updated"
                : "Check your inbox"
              : reset
              ? "Choose a new password"
              : "Forgot your password?"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invalid ? (
            <p role="alert">
              This link is invalid or expired.{" "}
              <Link className="underline" href="/auth/forgot-password">
                Request another link
              </Link>
            </p>
          ) : done ? (
            <p role="status">
              {reset
                ? "Sign in again with your new password."
                : "If that address has a verified password account, you’ll receive a reset link. Check your spam folder too."}
            </p>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => void submit(e)}
              onChange={() => setError("")}
            >
              {reset ? (
                <>
                  <label htmlFor="password">
                    New password (at least 8 characters)
                  </label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                  />
                  <label htmlFor="confirm">Confirm new password</label>
                  <Input
                    id="confirm"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    aria-invalid={!!error}
                    aria-describedby={error ? "recovery-error" : undefined}
                  />
                </>
              ) : (
                <>
                  <p>
                    Enter the email you use to sign in. If you still use a
                    username, sign in with it first to upgrade your account.
                  </p>
                  <label htmlFor="email">Email address</label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </>
              )}
              {error && (
                <p
                  role="alert"
                  id="recovery-error"
                  className="text-sm font-semibold text-red-700"
                >
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : reset
                  ? "Update password"
                  : "Send reset link"}
              </Button>
            </form>
          )}
          <Link
            className="mt-5 block text-center text-sm underline"
            href="/auth/login"
          >
            Back to sign in
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
