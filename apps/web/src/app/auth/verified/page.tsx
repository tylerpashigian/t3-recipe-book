import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { ButtonLink } from "~/components/button-link";
import { SignOutButton } from "~/components/sign-out-button";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { betterAuthServer } from "~/server/auth/config";

export default async function Verified({
  searchParams,
}: {
  searchParams: Promise<{
    result?: string;
    error?: string;
    callbackUrl?: string;
  }>;
}) {
  const { result, error, callbackUrl } = await searchParams;
  const session = await betterAuthServer.api.getSession({
    headers: await headers(),
  });
  const success = error === undefined && result === "verified";
  const login =
    typeof callbackUrl === "string"
      ? "/auth/login?callbackUrl=" + encodeURIComponent(callbackUrl)
      : "/auth/login";
  if (success && !session)
    redirect(login + (login.includes("?") ? "&" : "?") + "verified=1");
  return (
    <main className="min-h-dvh mx-auto flex max-w-md flex-col justify-center px-6 py-10">
      <Card variant="raised">
        <CardHeader>
          <CardTitle>
            {success
              ? "Email verified"
              : error === "TOKEN_EXPIRED"
              ? "Verification link expired"
              : "Invalid verification link"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <p>
              {success
                ? "Your email has been verified. You can sign in with your email and password."
                : "Sign in with your email and password to request a fresh verification link."}
            </p>
            {session ? (
              <>
                <p>
                  You’re currently signed in as{" "}
                  <strong className="break-all">{session.user.email}</strong>.
                </p>
                <ButtonLink href="/" size="full">
                  Continue with this account
                </ButtonLink>
                <SignOutButton
                  label="Sign out and switch accounts"
                  destination={login}
                />
              </>
            ) : (
              <ButtonLink href={login} size="full">
                Sign in
              </ButtonLink>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
