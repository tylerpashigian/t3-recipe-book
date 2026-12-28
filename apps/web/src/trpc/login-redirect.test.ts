import { TRPCClientError } from "@trpc/client";
import { afterEach, expect, test, vi } from "vitest";
import { createQueryClient } from "./query-client";
import { createLoginRedirect } from "~/utils/client-login-redirect";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

const signingOut = vi.hoisted(() => vi.fn());
vi.mock("~/service/auth-service", () => ({ isSigningOut: signingOut }));
afterEach(() => {
  vi.unstubAllGlobals();
  signingOut.mockReset();
});

function setup(pathname = "/recipe/create") {
  const replace = vi.fn();
  vi.stubGlobal("window", {
    location: { pathname, search: "?tag=a&tag=b", hash: "#steps", replace },
  });
  const client = createQueryClient(createLoginRedirect());
  return { client, replace };
}

function failure(code: string) {
  return Object.assign(new TRPCClientError(code), { data: { code } });
}

test("expired queries and mutations redirect once without retrying and retain the destination", async () => {
  const { client, replace } = setup();
  const error = failure("UNAUTHORIZED");
  const queryFn = vi.fn().mockRejectedValue(error);
  await expect(
    client.fetchQuery({ queryKey: ["protected"], queryFn }),
  ).rejects.toBe(error);
  expect(queryFn).toHaveBeenCalledTimes(1);
  expect(replace).toHaveBeenCalledTimes(1);
  const mutation = client
    .getMutationCache()
    .build(client, { mutationFn: queryFn });
  await expect(mutation.execute(undefined)).rejects.toBe(error);
  expect(replace).toHaveBeenCalledTimes(1);
  const login = new URL(
    String(replace.mock.calls[0]?.[0]),
    "https://example.test",
  );
  expect(login.pathname).toBe("/auth/login");
  expect(getLoginRedirectUrl(login.href)).toBe(
    "https://example.test/recipe/create?tag=a&tag=b#steps",
  );
  client.clear();
});

test.each([
  ["/recipe/1", "FORBIDDEN", false, false],
  ["/recipe/1", "UNAUTHORIZED", false, true],
  ["/recipe/1", "UNAUTHORIZED", true, false],
  ["/auth/login", "UNAUTHORIZED", false, false],
  ["/auth/upgrade", "UNAUTHORIZED", false, false],
] as const)(
  "mutation at %s with %s during logout %s redirects %s",
  async (path, code, logout, redirect) => {
    const { client, replace } = setup(path);
    signingOut.mockReturnValue(logout);
    const error = failure(code);
    const mutation = client.getMutationCache().build(client, {
      mutationFn: () => Promise.reject(error),
    });
    await expect(mutation.execute(undefined)).rejects.toBe(error);
    expect(replace).toHaveBeenCalledTimes(redirect ? 1 : 0);
    client.clear();
  },
);
