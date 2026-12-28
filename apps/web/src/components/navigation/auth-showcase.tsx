import { getCurrentLoginUrl } from "~/utils/login-redirect";
import type { Session } from "~/lib/auth-client";
import { FaUser } from "react-icons/fa6";
import { ButtonLink } from "~/components/button-link";
import { Button } from "@forked/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@forked/ui/avatar";

export type DrawerProfile = Pick<
  Session["user"],
  "id" | "name" | "email" | "image"
>;

type Props = {
  onClose: () => void;
  user?: DrawerProfile | null;
  onSignOut: () => void;
  isPending: boolean;
  hasError: boolean;
  onRetry: () => void;
};

export const AuthShowcase = ({
  onClose,
  user,
  onSignOut,
  isPending,
  hasError,
  onRetry,
}: Props) => {
  if (isPending) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 pt-4 motion-safe:animate-pulse"
      >
        <span className="sr-only">Checking your session</span>
        <div className="flex flex-col items-center">
          <div className="bg-secondary h-24 w-24 rounded-full border-4 border-white dark:border-gray-900" />
          <div className="bg-border my-1.5 h-3 w-28 rounded-full" />
          <div className="bg-secondary my-1 h-3 w-44 rounded-full" />
        </div>
        <div className="bg-border h-10 w-full rounded-md" />
        <div className="flex h-10 items-center">
          <div className="bg-secondary h-3 w-16 rounded-full" />
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="space-y-3 pt-4 text-center">
        <p role="alert">We couldn’t check your session.</p>
        <Button type="button" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  const displayName: string | undefined = user?.name ?? undefined;

  return (
    <div className="flex w-full flex-col items-center space-y-3 pt-4">
      {!!user ? (
        <>
          <div className="flex w-full flex-col items-center break-words text-center">
            <Avatar size="lg" variant="framed">
              <AvatarImage alt="User Avatar" src={user.image ?? ""} />
              <AvatarFallback>
                <FaUser />
              </AvatarFallback>
            </Avatar>
            {displayName ? (
              <h3 className="text-foreground max-w-full font-semibold">
                {displayName}
              </h3>
            ) : null}
            {user.email ? (
              <p className="text-forked-secondary-foreground max-w-full text-sm">
                {user.email}
              </p>
            ) : null}
          </div>
          <ButtonLink size="full" onClick={onClose} href={`/user/${user.id}`}>
            View Profile
          </ButtonLink>
          <Button type="button" size="full" variant="ghost" onClick={onSignOut}>
            Sign out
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
          <ButtonLink size="full" href={getCurrentLoginUrl()} onClick={onClose}>
            Sign in
          </ButtonLink>
          <ButtonLink size={"full"} href={"/auth/register"} onClick={onClose}>
            <>Create</>
          </ButtonLink>
        </>
      )}
    </div>
  );
};
