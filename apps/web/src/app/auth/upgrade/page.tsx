"use client";

import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import { useState } from "react";
import toast from "react-hot-toast";
import AuthCardLayout from "~/app/auth/auth-card-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import {
  getLoginRedirectUrl,
  getLoginUrl,
  getLoginReturnPath,
} from "~/utils/login-redirect";
import { useAccountUpgrade } from "~/hooks/data/account-upgrade";
import UpgradeForm from "./upgrade-form";

export default function Upgrade() {
  const { status, send, confirm } = useAccountUpgrade();
  const [editing, setEditing] = useState(false);
  async function sendCode(email: string) {
    if (await send.mutateAsync(email)) {
      setEditing(false);
      toast.success("Verification code sent. Check your inbox.");
    }
  }
  async function verify(code: string) {
    if (await confirm(code)) {
      sessionStorage.setItem("forked-upgraded", "yes");
      window.location.assign(getLoginRedirectUrl(window.location.href));
    }
  }
  const challenge = status.data;
  const codeStep = !!challenge?.email && !editing;
  return (
    <AuthCardLayout>
      <Card variant="raised">
        <CardHeader>
          <CardTitle>Let’s secure your account</CardTitle>
        </CardHeader>
        <CardContent>
          {status.isPending ? (
            <p role="status">Loading your upgrade…</p>
          ) : status.isError ? (
            <p role="alert">
              Unable to load your upgrade.{" "}
              <Button
                variant="link"
                size="compact"
                type="button"
                disabled={status.isFetching}
                onClick={() => void status.refetch()}
              >
                Try again
              </Button>
            </p>
          ) : !challenge ? (
            <p role="alert">
              Your upgrade session has expired.{" "}
              <ButtonLink
                variant="link"
                size="compact"
                href={getLoginUrl(
                  getLoginReturnPath(new URL(window.location.href)),
                )}
              >
                Sign in again
              </ButtonLink>
            </p>
          ) : (
            <UpgradeForm
              key={codeStep ? challenge.sentAt ?? "code" : "email"}
              email={challenge.email ?? ""}
              codeStep={codeStep}
              sentAt={challenge.sentAt}
              sending={send.isPending}
              onSubmit={codeStep ? verify : sendCode}
              onResend={async () => {
                if (challenge.email) await sendCode(challenge.email);
              }}
              onEdit={() => setEditing(true)}
            />
          )}
        </CardContent>
      </Card>
    </AuthCardLayout>
  );
}
