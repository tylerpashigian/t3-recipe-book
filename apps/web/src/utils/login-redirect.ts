// Server callers without a trusted origin accept only root-relative paths.
export function safeReturnPath(value: string | null, origin?: string): string {
  if (!value || (!origin && !value.startsWith("/"))) return "/";
  try {
    const base = origin ?? "https://local.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.username || url.password) return "/";
    const path = decodeURIComponent(url.pathname);
    if (
      path.startsWith("//") ||
      path.includes("\\") ||
      /^\/(api\/)?auth(?:\/|$)/i.test(path) ||
      [...url.searchParams.keys()].some((key) =>
        /^(token|code|callbackUrl)$/i.test(key),
      )
    )
      return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export function getLoginReturnPath(current: URL) {
  return safeReturnPath(
    current.searchParams.get("callbackUrl"),
    current.origin,
  );
}

export function getLoginRedirectUrl(loginUrl: string): string {
  const current = new URL(loginUrl);
  return current.origin + getLoginReturnPath(current);
}

export function getLoginUrl(returnTo: string) {
  const callbackUrl = safeReturnPath(returnTo);
  return callbackUrl === "/"
    ? "/auth/login"
    : "/auth/login?" + new URLSearchParams({ callbackUrl }).toString();
}

export function getCurrentLoginUrl() {
  if (typeof window === "undefined") return "/auth/login";
  const { pathname, search, hash } = window.location;
  return getLoginUrl(pathname + search + hash);
}
