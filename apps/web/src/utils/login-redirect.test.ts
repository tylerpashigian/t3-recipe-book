import { expect, test } from "vitest";
import {
  getLoginRedirectUrl,
  getLoginUrl,
  safeReturnPath,
} from "./login-redirect";

const origin = "https://example.test";
test.each([
  "/auth/reset-password?token=secret",
  "/auth/login",
  "/auth/register",
  "/auth/verified",
  "/auth/forgot-password",
  "/auth/upgrade",
  "/api/auth/reset-password/secret",
  "/%61uth/reset-password",
  "/recipe?token=secret",
  "/recipe?callbackURL=private",
  "//external.test/path",
  "/a/..//external.test",
  "https://external.test",
  "/%zz",
])("discards unsafe destinations at both boundaries: %s", (path) => {
  expect(getLoginUrl(path)).toBe("/auth/login");
  expect(
    getLoginRedirectUrl(
      origin + "/auth/login?callbackUrl=" + encodeURIComponent(path),
    ),
  ).toBe(origin + "/");
});
test("keeps same-origin recipe filters and anchors", () => {
  const path = "/recipe/123?tag=a&tag=b#steps";
  expect(safeReturnPath(origin + path, origin)).toBe(path);
  expect(getLoginRedirectUrl(origin + getLoginUrl(path))).toBe(origin + path);
});
