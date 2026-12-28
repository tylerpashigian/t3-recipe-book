import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { getLoginUrl } from "~/utils/login-redirect";

export function middleware(request: NextRequest) {
  // Cookie presence is only a hint. requireUser validates the session.
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(
    new URL(getLoginUrl(pathname + search), request.url),
  );
}

// Next.js statically analyzes these literals. Keep in sync with PROTECTED_ROUTES.
export const config = { matcher: ["/recipe/create"] };
