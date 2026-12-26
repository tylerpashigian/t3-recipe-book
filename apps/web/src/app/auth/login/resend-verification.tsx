"use client";

import { Button } from "@forked/ui/button";
import { useState } from "react";
import { useAuth } from "~/hooks/use-auth";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

export default function ResendVerification({ email }: { email: string }) {
  const { resendVerification } = useAuth();
  const [result, setResult] = useState<
    "pending" | Awaited<ReturnType<typeof resendVerification>> | null
  >(null);

  async function resend() {
    setResult("pending");
    setResult(
      await resendVerification(
        email,
        getLoginRedirectUrl(window.location.href),
      ),
    );
  }

  return (
    <div className="text-center text-sm">
      <Button
        type="button"
        variant="link"
        size="compact"
        disabled={result === "pending"}
        onClick={() => void resend()}
      >
        {result === "pending" ? "Requesting…" : "Resend verification email"}
      </Button>
      {result && result !== "pending" && (
        <p role="status">
          {result === "accepted"
            ? "If your account needs verification, check your inbox and spam folder for a link."
            : result === "rate-limited"
            ? "Wait a minute before requesting another link."
            : "Unable to request a link. Please try again."}
        </p>
      )}
    </div>
  );
}
