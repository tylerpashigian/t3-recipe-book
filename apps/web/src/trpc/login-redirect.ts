import { isSigningOut } from "~/lib/sign-out";
import { getLoginUrl } from "~/utils/login-redirect";

// A batch can report the same expired session for several operations.
export function createLoginRedirect() {
  let redirecting = false;
  return () => {
    const { pathname, search, hash } = window.location;
    if (redirecting || isSigningOut() || pathname.startsWith("/auth/")) return;
    redirecting = true;
    window.location.replace(getLoginUrl(pathname + search + hash));
  };
}
