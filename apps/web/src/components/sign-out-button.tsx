"use client";
import { useAuth } from "~/hooks/use-auth";
import { Button } from "@forked/ui/button";
export function SignOutButton({
  destination = "/",
  disabled = false,
  label = "Sign out",
}: {
  destination?: string;
  disabled?: boolean;
  label?: string;
}) {
  const { isSigningOut, signOut } = useAuth();
  return (
    <Button
      type="button"
      size="full"
      variant="ghost"
      disabled={disabled || isSigningOut}
      onClick={() => void signOut(destination)}
    >
      {isSigningOut ? "Signing out…" : label}
    </Button>
  );
}
