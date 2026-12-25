import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { login, loginWithGoogle } from "./auth-service";

const signIn = vi.hoisted(() => ({ email: vi.fn(), social: vi.fn() }));
vi.mock("~/lib/auth-client", () => ({ authClient: { signIn } }));
const start = vi.fn();
const input = {
  username: "cook@example.test",
  password: "test-password",
  callbackURL: "https://example.test/recipe/create",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", start);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test("signs in by email without starting an upgrade", async () => {
  signIn.email.mockResolvedValue({ error: null });
  expect(await login(input)).toBe("signed-in");
  expect(signIn.email).toHaveBeenCalledWith({
    email: input.username,
    password: input.password,
    callbackURL: input.callbackURL,
  });
  expect(start).not.toHaveBeenCalled();
});

test.each(["cook", input.username])(
  "preserves the legacy username %s",
  async (username) => {
    signIn.email.mockResolvedValue({ error: { status: 401 } });
    start.mockResolvedValue(Response.json({ upgrade: true }));
    expect(await login({ ...input, username })).toBe("upgrade");
    expect(start).toHaveBeenCalledWith(
      "/api/auth/upgrade/start",
      expect.objectContaining({
        body: JSON.stringify({ username, password: input.password }),
      }),
    );
    expect(signIn.email).toHaveBeenCalledTimes(username.includes("@") ? 1 : 0);
  },
);

test.each([
  [{ code: "EMAIL_NOT_VERIFIED", status: 403 }, "unverified"],
  [{ status: 429 }, "rate-limited"],
  [{ status: 503 }, "unavailable"],
] as const)("does not start an upgrade after %o", async (error, result) => {
  signIn.email.mockResolvedValue({ error });
  expect(await login(input)).toBe(result);
  expect(start).not.toHaveBeenCalled();
});

test("passes the intended destination to Google sign-in", async () => {
  signIn.social.mockResolvedValue({ error: null });
  expect(await loginWithGoogle(input.callbackURL)).toBe(true);
  expect(signIn.social).toHaveBeenCalledWith({
    provider: "google",
    callbackURL: input.callbackURL,
  });
});
