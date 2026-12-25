"use client";

import { useForm } from "@tanstack/react-form";
import { Button } from "@forked/ui/button";
import { Input } from "@forked/ui/input";
import { useState } from "react";
import { useAuth } from "~/hooks/use-auth";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

export default function ResendVerification() {
  const { resendVerification } = useAuth();
  const [message, setMessage] = useState("");
  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      setMessage("");
      const result = await resendVerification(
        value.email,
        getLoginRedirectUrl(window.location.href),
      );
      setMessage(
        result === "accepted"
          ? "If your account needs verification, check your inbox and spam folder for a link."
          : result === "rate-limited"
          ? "Wait a minute before requesting another link."
          : "Unable to request a link. Please try again.",
      );
    },
  });
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer underline">
        Resend verification email
      </summary>
      <form
        className="mt-3 flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="email">
          {(field) => (
            <>
              <label htmlFor="resend-email">Account email</label>
              <Input
                id="resend-email"
                type="email"
                required
                autoComplete="email"
                value={field.state.value}
                onChange={(e) => {
                  setMessage("");
                  field.handleChange(e.target.value);
                }}
              />
            </>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(busy) => (
            <Button type="submit" size="full" disabled={busy}>
              {busy ? "Requesting…" : "Request verification link"}
            </Button>
          )}
        </form.Subscribe>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
