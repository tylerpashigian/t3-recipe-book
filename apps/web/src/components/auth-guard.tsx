"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@forked/ui/alert-dialog";
import { useAuth } from "~/hooks/use-auth";
import { redirectToLogin } from "~/utils/client-login-redirect";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { session, isPending, error, isRefetching, refetchSession } = useAuth();
  const previousFocus = useRef<HTMLElement | null>(null);
  const userId = session?.user.id;
  const [owner, setOwner] = useState<string>();
  const [failed, setFailed] = useState(false);

  // Better Auth clears the error before a retry confirms the retained identity.
  const recovering = !!error || (failed && isRefetching);
  useEffect(() => {
    if (isPending || isRefetching) return;
    setFailed(!!error);
    if (error) return;
    if (!userId) redirectToLogin();
    else if (!owner) setOwner(userId);
  }, [isPending, isRefetching, error, userId, owner]);

  // SessionIdentitySync reloads on account changes. Never reuse another user's draft.
  const keepPage = owner && (recovering || userId === owner);
  return (
    <>
      {keepPage && children}
      {recovering ? (
        <AlertDialog open>
          <AlertDialogContent
            variant="responsive"
            backdrop="opaque"
            onOpenAutoFocus={() => {
              const active = document.activeElement;
              previousFocus.current =
                active instanceof HTMLElement ? active : null;
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              previousFocus.current?.focus({ preventScroll: true });
            }}
            onEscapeKeyDown={(event) => event.preventDefault()}
          >
            <AlertDialogTitle>We couldn’t check your session</AlertDialogTitle>
            <AlertDialogDescription>
              Check your connection and try again to continue.
            </AlertDialogDescription>
            <AlertDialogCancel
              disabled={isRefetching}
              onClick={(event) => {
                event.preventDefault();
                void refetchSession();
              }}
            >
              {isRefetching ? "Checking session…" : "Try again"}
            </AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        !keepPage && (
          <main className="flex min-h-[100svh] flex-col items-center justify-center gap-4 px-6 text-center">
            <p role="status">
              {isPending || isRefetching || userId
                ? "Checking your session…"
                : "Redirecting…"}
            </p>
          </main>
        )
      )}
    </>
  );
}
