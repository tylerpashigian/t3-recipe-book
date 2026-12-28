import { isSigningOut } from "~/service/auth-service";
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

// A session change and a failed tRPC operation can occur in the same document.
// One full navigation also discards the previous user's in-memory query cache.
export const redirectToLogin = createLoginRedirect();
