"use client";

/**
 * v0 by Vercel.
 * @see https://v0.dev/t/plBYy1Gcqzx
 */
import React, { useState } from "react";
import { authClient, useSession, type Session } from "~/lib/auth-client";

import { FaUser } from "react-icons/fa6";
import NavbarStatic from "./navbar-static";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@forked/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@forked/ui/avatar";
import { useViewportPosition } from "~/hooks/use-viewport-position";
import { cn } from "~/lib/utils";

type Props = {
  setIsDrawerOpen: (isOpen: boolean) => void;
  session: Session | null;
};

export const AuthShowcase = ({ setIsDrawerOpen, session }: Props) => {
  const displayName: string | undefined = session?.user.name ?? undefined;

  return (
    <div className="flex min-w-[20vw] flex-col items-start space-y-3">
      <div className="flex w-full flex-col items-center space-y-3 pt-4">
        {!!session ? (
          <>
            <div className="flex flex-col items-center md:items-center">
              <Avatar size="lg" variant="framed">
                <AvatarImage
                  alt="User Avatar"
                  src={session.user?.image ?? ""}
                />
                <AvatarFallback>
                  <FaUser />
                </AvatarFallback>
              </Avatar>
              {displayName ? (
                <h3 className="text-foreground font-semibold">{displayName}</h3>
              ) : null}
              {session.user.email ? (
                <p className="text-forked-secondary-foreground text-sm">
                  {session.user.email}
                </p>
              ) : null}
            </div>
            <ButtonLink
              size="full"
              onClick={() => setIsDrawerOpen(false)}
              href={`/user/${session.user.id}`}
            >
              View Profile
            </ButtonLink>
            <Button
              size={"full"}
              onClick={() =>
                void authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => window.location.assign("/"),
                  },
                })
              }
              variant={"ghost"}
            >
              <>{"Sign out"}</>
            </Button>
          </>
        ) : (
          <>
            <div className="text-center">
              <h3 className="text-foreground mb-2 text-lg font-semibold">
                Join the Forked Community
              </h3>
              <p
                className="text-forked-secondary-foreground text-sm md:max-w-xs"
                id="problem-text"
              >
                Create an account to save your favorite recipes, share your
                culinary creations, and connect with fellow food lovers.
              </p>
            </div>
            <Button
              size={"full"}
              onClick={() =>
                window.location.assign(
                  "/auth/login?callbackUrl=" +
                    encodeURIComponent(window.location.href),
                )
              }
            >
              <>{"Sign in"}</>
            </Button>
            <ButtonLink
              size={"full"}
              href={"/auth/register"}
              onClick={() => setIsDrawerOpen(false)}
            >
              <>Create</>
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
};

const Navbar = () => {
  const { data: session } = useSession();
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
              <ButtonLink href={"/recipe/create"}>Create Recipe</ButtonLink>
            )}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger>
                {session ? (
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
                <AuthShowcase setIsDrawerOpen={setIsOpen} session={session} />
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </div>
    </>
  );
};

export default Navbar;
