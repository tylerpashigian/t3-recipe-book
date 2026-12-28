import { readdirSync } from "node:fs";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, middleware } from "./middleware";
import { PROTECTED_ROUTES } from "./utils/protected-routes";

const origin = "https://forked.example";
const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });

describe("protected routes", () => {
  it("keeps the page tree, route list and literal matchers aligned", () => {
    const pages = readdirSync(new URL("./app/(protected)/", import.meta.url), {
      recursive: true,
      encoding: "utf8",
    })
      .filter((file) => file.replaceAll("\\", "/").endsWith("/page.tsx"))
      .map(
        (file) => "/" + file.replaceAll("\\", "/").replace(/\/page\.tsx$/, ""),
      );
    const routes = Object.values(PROTECTED_ROUTES).sort();
    expect(pages.sort()).toEqual(routes);
    expect([...config.matcher].sort()).toEqual(routes);
    for (const route of routes) expect(matches(route)).toBe(true);
  });

  it.each([
    "/",
    "/recipes",
    "/recipe/123",
    "/auth/login",
    "/api/auth/get-session",
  ])("leaves %s public", (path) => {
    expect(matches(path)).toBe(false);
  });

  it("redirects anonymous visitors and retains repeated query parameters", () => {
    const path = "/recipe/create?a=1&a=2";
    const response = middleware(new NextRequest(origin + path));
    expect(response.status).toBe(307);
    const target = new URL(response.headers.get("location") ?? "");
    expect(target.origin + target.pathname).toBe(origin + "/auth/login");
    expect(target.searchParams.get("callbackUrl")).toBe(path);
  });

  it("omits sensitive callbacks", () => {
    const response = middleware(
      new NextRequest(origin + "/recipe/create?token=secret"),
    );
    expect(response.headers.get("location")).toBe(origin + "/auth/login");
  });

  it.each(["better-auth.session_token", "__Secure-better-auth.session_token"])(
    "defers validation of %s to the server",
    (name) => {
      const response = middleware(
        new NextRequest(origin + "/recipe/create", {
          headers: { cookie: name + "=unverified" },
        }),
      );
      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );
});
