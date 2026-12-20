"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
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
      response.status >= 500
        ? "We couldn’t complete that request. Please try again."
        : response.status === 429
        ? "Please wait a minute before trying again."
        : response.status === 409
        ? "This email is unavailable. Try another address or contact support."
        : action === "confirm"
        ? "That code is incorrect. Enter the latest eight-digit code."
        : "Check your details and try again.",
    );
  return (await response.json()) as { email?: string; sentAt?: string };
}

export default function Upgrade() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(true);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => {
    void request("status")
      .then((result) => {
        if (!result) setExpired(true);
        if (result?.email) {
          setEmail(result.email);
          if (result.sentAt)
            setSeconds(
              Math.max(
                0,
                60 -
                  Math.floor((Date.now() - Date.parse(result.sentAt)) / 1000),
              ),
            );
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
      if (action === "confirm") {
        sessionStorage.setItem("forked-upgraded", "yes");
        return window.location.assign(
          getLoginRedirectUrl(window.location.href),
        );
      }
      setSeconds(60);
      setSent(true);
      setCode("");
      toast.success("Verification code sent. Check your inbox.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh mx-auto flex max-w-md flex-col justify-center px-6 py-10">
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
                    aria-invalid={!!message}
                    aria-describedby={message ? "upgrade-error" : undefined}
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{8}"
                    value={code}
                    onChange={(e) => {
                      setMessage("");
                      setCode(e.target.value);
                    }}
                  />
                </>
              ) : (
                <>
                  <label htmlFor="email">
                    Email address for future sign-ins
                  </label>
                  <Input
                    id="email"
                    aria-invalid={!!message}
                    aria-describedby={message ? "upgrade-error" : undefined}
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setMessage("");
                      setEmail(e.target.value);
                    }}
                  />
                </>
              )}
              {message && (
                <p
                  id="upgrade-error"
                  role="alert"
                  className="text-sm font-semibold text-red-700 dark:text-red-400"
                >
                  {message}
                </p>
              )}
              <Button disabled={busy} type="submit">
                {busy
                  ? "Please wait…"
                  : sent
                  ? "Verify and continue"
                  : "Send verification code"}
              </Button>
              {sent && (
                <>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy || seconds > 0}
                    onClick={() => void submit("send")}
                  >
                    {seconds ? `Resend in ${seconds}s` : "Resend code"}
                  </Button>
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setSent(false);
                      setMessage("");
                      setCode("");
                    }}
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
