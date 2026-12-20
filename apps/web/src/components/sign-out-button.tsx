"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@forked/ui/button";
import { signOut } from "~/lib/sign-out";

export function SignOutButton({
  destination = "/",
  cancelUpgrade = false,
  disabled = false,
  label = "Sign out",
}: {
  destination?: string;
  cancelUpgrade?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      type="button"
      size="full"
      variant="ghost"
      disabled={disabled || pending}
      onClick={() => {
        setPending(true);
        void signOut(destination, cancelUpgrade).catch((error: Error) => {
          setPending(false);
          toast.error(error.message);
        });
      }}
    >
      {pending ? "Signing out…" : label}
    </Button>
  );
}
