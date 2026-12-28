"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { SignOutButton } from "~/components/sign-out-button";
import ResendVerification from "./resend-verification";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

import { useAuth } from "~/hooks/use-auth";
import toast from "react-hot-toast";
import { useForm } from "@tanstack/react-form";

import Separator from "@forked/ui/separator";
import WithNavBar from "~/components/navigation/with-navbar";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import { Field, FieldLabel, FieldError, FieldGroup } from "@forked/ui/field";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import type { LoginFormModel } from "~/models/user";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

const Login = () => {
  const { login, loginWithGoogle, isAuthenticated, error, isRefetching } =
    useAuth();
  const getRedirectTo = () => getLoginRedirectUrl(window.location.href);

  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const navigating = useRef(false);
  function finishLogin() {
    if (navigating.current) return;
    navigating.current = true;
    window.location.replace(getLoginRedirectUrl(window.location.href));
  }
  useEffect(() => {
    if (isAuthenticated && !error && !isRefetching) finishLogin();
  }, [isAuthenticated, error, isRefetching]);

  const form = useForm<LoginFormModel>({
    defaultValues: {
      username: "",
      password: "",
    },
    onSubmit: async ({ value: { username, password }, formApi }) => {
      setUnverifiedEmail(null);
      const callbackURL = getRedirectTo();
      const result = await login({ username, password, callbackURL });
      switch (result) {
        case "signed-in":
          return finishLogin();
        case "upgrade":
          return window.location.assign(
            "/auth/upgrade?callbackUrl=" + encodeURIComponent(callbackURL),
          );
        case "unverified":
          if (formApi.getFieldValue("username") !== username) return;
          setUnverifiedEmail(username.trim());
          return void toast.error(
            "Check your inbox or request another verification email below.",
          );
        case "unavailable":
          return void toast.error(
            "Unable to sign in or send verification. Please try again.",
          );
        case "rate-limited":
          return void toast.error("Please wait before trying again.");
        case "invalid":
          return void toast.error(
            "Unable to sign in. Check your details or use your email if you already upgraded.",
          );
      }
    },
  });

  async function handleGoogleLogin() {
    if (!(await loginWithGoogle(getRedirectTo())))
      toast.error("Unable to sign in with Google. Please try again.");
  }

  return (
    <WithNavBar classes="bg-forked-neutral">
      <main className="mx-auto flex max-w-6xl items-center justify-center px-6 py-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <Link
              href="/"
              className="flex items-center gap-1 text-lg font-semibold"
            >
              <img src="/forked-logo.png" alt="Logo" className="h-8 w-8" />
              <span>Forked</span>
            </Link>
            <p className="text-forked-secondary-foreground mt-2">
              Welcome back to your recipe collection
            </p>
          </div>

          <Card variant="raised">
            <CardHeader align="center">
              <CardTitle>Sign In</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                size="full"
                onClick={() => void handleGoogleLogin()}
              >
                Sign in with Google
              </Button>
              <p className="mt-1 text-sm">
                New Google accounts use your Google name publicly.
              </p>
              <div className="relative my-4">
                <Separator />
                <span className="bg-forked-background absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-sm">
                  or
                </span>
              </div>

              <form
                onChange={() => setUnverifiedEmail(null)}
                onSubmit={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void form.handleSubmit();
                }}
                className="flex flex-col gap-4"
              >
                <FieldGroup compact>
                  <form.Field
                    name="username"
                    validators={{
                      onChange: ({ value }) =>
                        value === ""
                          ? "Please enter your email or username"
                          : undefined,
                    }}
                  >
                    {(field) => {
                      const invalid = field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="username">
                            Email or username
                          </FieldLabel>

                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid ? "username-error" : undefined
                            }
                            id="username"
                            placeholder="Email or username"
                            required
                            type="text"
                            autoComplete="username"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                          />

                          {invalid && (
                            <FieldError id="username-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>

                  <form.Field
                    name="password"
                    validators={{
                      onChange: ({ value }) =>
                        value === "" ? "Please enter a password" : undefined,
                    }}
                  >
                    {(field) => {
                      const invalid = field.state.meta.errors.length > 0;
                      return (
                        <Field data-invalid={invalid}>
                          <FieldLabel htmlFor="password">Password</FieldLabel>

                          <Input
                            aria-invalid={invalid}
                            aria-describedby={
                              invalid ? "password-error" : undefined
                            }
                            id="password"
                            required
                            type="password"
                            placeholder="password"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                          />

                          {invalid && (
                            <FieldError id="password-error">
                              {field.state.meta.errors.join(", ")}
                            </FieldError>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                </FieldGroup>

                {unverifiedEmail && (
                  <ResendVerification email={unverifiedEmail} />
                )}
                <ButtonLink
                  variant="link"
                  size="compact"
                  href="/auth/forgot-password"
                >
                  Forgot your password?
                </ButtonLink>
                <form.Subscribe
                  selector={(state) =>
                    [
                      state.canSubmit,
                      state.isSubmitting,
                      state.isTouched,
                    ] as const
                  }
                >
                  {([canSubmit, isSubmitting, isTouched]) => {
                    const isDisabled = !canSubmit || isSubmitting || !isTouched;
                    return (
                      <div className="flex flex-col gap-2">
                        <Button
                          type="submit"
                          size={"full"}
                          disabled={isDisabled}
                        >
                          Sign In
                        </Button>
                        <ButtonLink variant={"ghost"} href="/auth/register">
                          Don&apos;t have an account? Create one
                        </ButtonLink>
                      </div>
                    );
                  }}
                </form.Subscribe>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </WithNavBar>
  );
};

function LoginContent() {
  if (useSearchParams().get("signOut") === "retry")
    return (
      <WithNavBar classes="bg-forked-neutral">
        <main className="mx-auto max-w-md px-6 py-10">
          <Card variant="raised">
            <CardHeader>
              <CardTitle>Finish signing out</CardTitle>
            </CardHeader>
            <CardContent>
              <p role="alert">
                We couldn’t confirm that sign-out finished on this device. A
                temporary account upgrade may still be active. Retry before
                leaving this device.
              </p>
              <SignOutButton destination="/auth/login" label="Retry sign-out" />
            </CardContent>
          </Card>
        </main>
      </WithNavBar>
    );

  return <Login />;
}
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
