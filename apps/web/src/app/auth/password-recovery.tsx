"use client";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { ButtonLink } from "~/components/button-link";
import { Button } from "@forked/ui/button";
import { Field, FieldLabel, FieldError, FieldGroup } from "@forked/ui/field";
import { Input } from "@forked/ui/input";
import AuthCardLayout from "~/app/auth/auth-card-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@forked/ui/card";
import { useAuth } from "~/hooks/use-auth";

type Outcome = "accepted" | "invalid" | "offline" | "unavailable" | "mismatch";
type Submit = (result: Outcome) => void;

export default function PasswordRecovery({ token }: { token?: string }) {
  const [result, setResult] = useState<Outcome | null>(null);
  const reset = token !== undefined;
  const done = result === "accepted";
  const error =
    result === "offline"
      ? "Check your connection and try again."
      : result === "mismatch"
      ? "The passwords don’t match."
      : result === "unavailable"
      ? reset
        ? "Unable to reset your password. Please try again."
        : "Unable to request a link. Wait a minute and try again."
      : null;
  return (
    <AuthCardLayout>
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
          {token === "" || result === "invalid" ? (
            <p role="alert">
              This link is invalid or expired.{" "}
              <ButtonLink
                variant="link"
                size="compact"
                href="/auth/forgot-password"
              >
                Request another link
              </ButtonLink>
            </p>
          ) : done ? (
            <p role="status">
              {reset
                ? "Sign in again with your new password."
                : "If that address has a verified password account, you’ll receive a reset link. Check your spam folder too."}
            </p>
          ) : (
            <div onChange={() => setResult(null)}>
              {reset ? (
                <ResetForm
                  token={token}
                  onResult={setResult}
                  mismatch={result === "mismatch"}
                />
              ) : (
                <RequestForm onResult={setResult} />
              )}
              {error && <FieldError id="recovery-error">{error}</FieldError>}
            </div>
          )}
          <ButtonLink variant="link" size="full" href="/auth/login">
            Back to sign in
          </ButtonLink>
        </CardContent>
      </Card>
    </AuthCardLayout>
  );
}

function RequestForm({ onResult }: { onResult: Submit }) {
  const { requestPasswordReset } = useAuth();
  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) =>
      onResult(await requestPasswordReset(value.email)),
  });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <p>
        Enter the email you use to sign in. If you still use a username, sign in
        with it first to upgrade your account.
      </p>
      <Field>
        <FieldLabel htmlFor="email">Email address</FieldLabel>
        <form.Field name="email">
          {(field) => (
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          )}
        </form.Field>
      </Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(pending) => (
          <Button type="submit" disabled={pending}>
            {pending ? "Please wait…" : "Send reset link"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}

function ResetForm({
  token,
  onResult,
  mismatch,
}: {
  token: string;
  onResult: Submit;
  mismatch: boolean;
}) {
  const { resetPassword } = useAuth();
  const form = useForm({
    defaultValues: { password: "", confirm: "" },
    onSubmit: async ({ value }) => {
      if (value.password !== value.confirm) return onResult("mismatch");
      onResult(await resetPassword(token, value.password));
    },
  });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        {(["password", "confirm"] as const).map((name) => (
          <form.Field name={name} key={name}>
            {(field) => (
              <Field>
                <FieldLabel htmlFor={name}>
                  {name === "password"
                    ? "New password (at least 8 characters)"
                    : "Confirm new password"}
                </FieldLabel>
                <Input
                  id={name}
                  name={name}
                  type="password"
                  autoComplete="new-password"
                  minLength={name === "password" ? 8 : undefined}
                  maxLength={128}
                  required
                  aria-invalid={name === "confirm" && mismatch}
                  aria-describedby={
                    name === "confirm" && mismatch
                      ? "recovery-error"
                      : undefined
                  }
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </Field>
            )}
          </form.Field>
        ))}
      </FieldGroup>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(pending) => (
          <Button type="submit" disabled={pending}>
            {pending ? "Please wait…" : "Update password"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
