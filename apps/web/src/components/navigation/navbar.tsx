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
import { AuthShowcase } from "./auth-showcase";

const Navbar = () => {
  const { session, isPending, isRefetching, error, refetchSession } = useAuth();
  const checkingSession = isPending || isRefetching;
  const [isOpen, setIsOpen] = useState(false);
  const { ref: scrollMarker, isAbove: scrolled } = useViewportPosition();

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
            {!!session && (
              <ButtonLink href={PROTECTED_ROUTES.createRecipe}>
                Create Recipe
              </ButtonLink>
            )}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger>
                {checkingSession || error != null || session != null ? (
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
                <AuthShowcase
                  onClose={() => setIsOpen(false)}
                  session={session}
                  isPending={checkingSession}
                  hasError={!!error}
                  onRetry={() => void refetchSession()}
                />
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </div>
    </>
  );
};

export default Navbar;
