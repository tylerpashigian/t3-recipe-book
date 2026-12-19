"use client";

import { useEffect, useState } from "react";
import { Button } from "@forked/ui/button";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

async function request(action: string, data?: Record<string, string>) {
  const response = await fetch(
    "/api/auth/upgrade/" + action,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (response.status === 401) return null;
  if (!response.ok)
    throw new Error(
      response.status === 429
        ? "Please wait a minute before trying again."
        : response.status === 409
        ? "This email is unavailable. Try another address or contact support."
        : "Check your details and try again.",
    );
  return (await response.json()) as { email?: string };
}

export default function Upgrade() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => {
    void request("status")
      .then((result) => {
        if (!result) setExpired(true);
        if (result?.email) {
          setEmail(result.email);
          setSent(true);
        }
      })
      .catch(() =>
        setMessage("Unable to load your upgrade. Please sign in again."),
      )
      .finally(() => setBusy(false));
  }, []);
  async function submit(action: "send" | "confirm" | "cancel") {
    setBusy(true);
    setMessage("");
    try {
      const result = await request(
        action,
        action === "confirm" ? { code } : action === "send" ? { email } : {},
      );
      if (action === "cancel") return window.location.assign("/auth/login");
      if (!result) return setExpired(true);
      if (action === "confirm")
        return window.location.assign(
          getLoginRedirectUrl(window.location.href),
        );
      setSent(true);
      setCode("");
      setMessage("A fresh code is ready. Use the latest one.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <Card variant="raised">
        <CardHeader>
          <CardTitle>Let’s secure your account</CardTitle>
        </CardHeader>
        <CardContent>
          {expired ? (
            <p role="alert">
              Your upgrade session has expired.{" "}
              <a
                className="underline"
                href={
                  typeof window === "undefined"
                    ? "/auth/login"
                    : "/auth/login" + window.location.search
                }
              >
                Sign in again
              </a>
            </p>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submit(sent ? "confirm" : "send");
              }}
            >
              <p>
                We’re improving account security. Verify your email to continue
                using Forked. Your recipes, favorites and password will stay the
                same.
              </p>
              {sent ? (
                <>
                  <label htmlFor="code">
                    Enter the eight-digit code for {email}
                  </label>
                  <Input
                    id="code"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{8}"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <label htmlFor="email">
                    Email address for future sign-ins
                  </label>
                  <Input
                    id="email"
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </>
              )}
              {process.env.NODE_ENV === "development" && (
                <p className="text-sm">
                  Local testing only. Find your code in the server terminal.
                </p>
              )}
              {message && <p role="status">{message}</p>}
              <Button disabled={busy} type="submit">
                {sent ? "Verify and continue" : "Send verification code"}
              </Button>
              {sent && (
                <>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy}
                    onClick={() => void submit("send")}
                  >
                    Resend code
                  </Button>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy}
                    onClick={() => setSent(false)}
                  >
                    Change email
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                type="button"
                disabled={busy}
                onClick={() => void submit("cancel")}
              >
                Sign out
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
