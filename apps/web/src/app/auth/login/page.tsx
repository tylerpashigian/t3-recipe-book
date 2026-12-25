"use client";

import ResendVerification from "./resend-verification";
import Link from "next/link";

import { useAuth } from "~/hooks/use-auth";
import toast from "react-hot-toast";
import { useForm } from "@tanstack/react-form";

import Separator from "@forked/ui/separator";
import WithNavBar from "~/components/navigation/with-navbar";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import { Input } from "@forked/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { AuthFormModel } from "~/models/user";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

const Login = () => {
  const { login, loginWithGoogle } = useAuth();
  const getRedirectTo = () => getLoginRedirectUrl(window.location.href);

  const form = useForm<AuthFormModel>({
    defaultValues: {
      username: "",
      password: "",
    },
    onSubmit: async ({ value: { username, password } }) => {
      const callbackURL = getRedirectTo();
      const result = await login({ username, password, callbackURL });
      switch (result) {
        case "signed-in":
          return window.location.assign(callbackURL);
        case "upgrade":
          return window.location.assign(
            "/auth/upgrade?callbackUrl=" + encodeURIComponent(callbackURL),
          );
        case "unverified":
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
              <div className="relative my-6">
                <Separator />
                <span className="bg-forked-background absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-sm">
                  or
                </span>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void form.handleSubmit();
                }}
                className="flex flex-col gap-4"
              >
                <form.Field
                  name="username"
                  validators={{
                    onChange: ({ value }) =>
                      value === ""
                        ? "Please enter your email or username"
                        : undefined,
                  }}
                >
                  {(field) => (
                    <div>
                      <label
                        className="mb-1 block text-sm font-bold text-gray-700"
                        htmlFor="username"
                      >
                        Email or username
                      </label>
                      <div className="mt-2">
                        <Input
                          id="username"
                          placeholder="Email or username"
                          required
                          type="text"
                          autoComplete="username"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>

                <form.Field
                  name="password"
                  validators={{
                    onChange: ({ value }) =>
                      value === "" ? "Please enter a password" : undefined,
                  }}
                >
                  {(field) => (
                    <div>
                      <label
                        className="mb-1 block text-sm font-bold text-gray-700"
                        htmlFor="password"
                      >
                        Password
                      </label>
                      <div className="mt-2">
                        <Input
                          id="password"
                          required
                          type="password"
                          placeholder="password"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>

                <Link
                  href="/auth/forgot-password"
                  className="text-sm underline"
                >
                  Forgot your password?
                </Link>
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
                      <div className="mt-2 flex flex-col gap-4">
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
              <ResendVerification />
            </CardContent>
          </Card>
        </div>
      </main>
    </WithNavBar>
  );
};

export default Login;
