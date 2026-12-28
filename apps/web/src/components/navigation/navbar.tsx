"use client";

/**
 * v0 by Vercel.
 * @see https://v0.dev/t/plBYy1Gcqzx
 */
import React, { useState } from "react";
import { PROTECTED_ROUTES } from "~/utils/protected-routes";
import { useAuth } from "~/hooks/use-auth";

import { FaUser } from "react-icons/fa6";
import NavbarStatic from "./navbar-static";
import { ButtonLink } from "~/components/button-link";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@forked/ui/sheet";
import { useViewportPosition } from "~/hooks/use-viewport-position";
import { cn } from "~/lib/utils";
import { AuthShowcase, type DrawerProfile } from "./auth-showcase";

const Navbar = () => {
  const {
    session,
    isPending,
    isRefetching,
    error,
    refetchSession,
    signOut,
    isSigningOut,
  } = useAuth();
  // Radix keeps the sheet mounted during its exit animation. Keep the
  // profile stable while Better Auth clears and rechecks the session.
  const [closingProfile, setClosingProfile] = useState<DrawerProfile | null>(
    null,
  );
  const profile = isSigningOut ? closingProfile : session?.user;
  const checkingSession =
    !isSigningOut && (isPending || (isRefetching && !profile));
  const [isOpen, setIsOpen] = useState(false);
  const { ref: scrollMarker, isAbove: scrolled } = useViewportPosition();

  function handleSignOut() {
    if (!session || isSigningOut) return;
    const { id, email, name, image } = session.user;
    setClosingProfile({ id, email, name, image });
    setIsOpen(false);
    void signOut("/");
  }

  return (
    <>
      <div
        ref={scrollMarker}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[10px] w-px"
      />
      <div
        className={cn(
          "fixed left-0 right-0 top-0 z-50 transition-all duration-300 ease-in-out",
          scrolled ? "mt-4 px-4 sm:px-6 lg:px-8" : "mt-0 px-0",
        )}
      >
        <header
          className={cn(
            "flex w-full justify-between border-b p-2 transition-all duration-300 ease-in-out",
            scrolled
              ? "frosted-bar mx-auto"
              : "bg-background w-full rounded-none border-b",
          )}
        >
          <NavbarStatic />
          <div className="flex gap-2">
            {checkingSession && (
              <div
                aria-hidden="true"
                className="bg-secondary h-10 w-32 rounded-md motion-safe:animate-pulse"
              />
            )}
            {!!profile && (
              <ButtonLink href={PROTECTED_ROUTES.createRecipe}>
                Create Recipe
              </ButtonLink>
            )}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger disabled={isSigningOut}>
                {checkingSession || error != null || profile != null ? (
                  <div>
                    <FaUser />
                    <span className="sr-only">Toggle user menu</span>
                  </div>
                ) : (
                  <>Login</>
                )}
              </SheetTrigger>
              <SheetContent aria-describedby={undefined}>
                <SheetHeader>
                  <SheetTitle>
                    <div className="flex items-center gap-1 text-lg font-semibold">
                      <img
                        src="/forked-logo.png"
                        alt="Logo"
                        className="h-6 w-6"
                      />
                      <span>Forked</span>
                    </div>
                  </SheetTitle>
                </SheetHeader>
                <div className="w-full sm:w-80">
                  <AuthShowcase
                    onClose={() => setIsOpen(false)}
                    user={profile}
                    onSignOut={handleSignOut}
                    isPending={checkingSession}
                    hasError={!isSigningOut && !!error}
                    onRetry={() => void refetchSession()}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </div>
    </>
  );
};

export default Navbar;
