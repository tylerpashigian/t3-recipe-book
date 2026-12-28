import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { login, loginWithGoogle } from "./auth-service";

const client = vi.hoisted(() => ({
  signIn: { email: vi.fn(), social: vi.fn() },
  signOut: vi.fn(),
  getSession: vi.fn(),
}));
vi.mock("~/lib/auth-client", () => ({ authClient: client }));

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sign in", () => {
  const { signIn } = client;
  const start = vi.fn();
  const input = {
    username: "cook@example.test",
    password: "test-password",
    callbackURL: "https://example.test/recipe/create",
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", start);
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
      expect(signIn.email).toHaveBeenCalledTimes(
        username.includes("@") ? 1 : 0,
      );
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
});

describe("sign out", () => {
  const replace = vi.fn();

  beforeEach(() => {
    // Each test needs a fresh module-level sign-out lock.
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal("window", { location: { replace } });
    client.signOut.mockResolvedValue({ data: { success: true }, error: null });
    client.getSession.mockResolvedValue({ data: null, error: null });
  });
  test("does not redirect or keep the navigation lock after a failed logout", async () => {
    const { signOut, isSigningOut } = await import("./auth-service");
    client.signOut.mockResolvedValueOnce({ error: { message: "failed" } });
    client.getSession.mockResolvedValueOnce({
      data: { user: { id: "active" } },
    });
    await expect(signOut("/")).rejects.toThrow("confirm sign-out");
    expect(isSigningOut()).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    expect(client.getSession).toHaveBeenCalledOnce();
  });

  test("stays on the page if the server still has a session", async () => {
    const { signOut } = await import("./auth-service");
    client.getSession.mockResolvedValueOnce({
      data: { user: { id: "existing" } },
    });
    await expect(signOut("/")).rejects.toThrow();
    expect(replace).not.toHaveBeenCalled();
  });

  test("cancels the upgrade and signs out once before replacing the page", async () => {
    const cancel = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", cancel);
    const { signOut, isSigningOut } = await import("./auth-service");
    const pending = signOut("/auth/login");
    expect(isSigningOut()).toBe(true);
    await signOut("/");
    await pending;
    expect(cancel).toHaveBeenCalledWith(
      "/api/auth/upgrade/cancel",
      expect.objectContaining({ method: "POST" }),
    );
    expect(client.signOut).toHaveBeenCalledTimes(1);
    expect(client.getSession).toHaveBeenCalledWith({
      query: { disableCookieCache: true },
      fetchOptions: { cache: "no-store" },
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith("/auth/login");
  });

  test.each(["rejected", "failed", "check", "logout"])(
    "clears personalized state on partial sign-out (%s)",
    async (failure) => {
      if (failure === "rejected")
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
      if (failure === "failed")
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
      if (failure === "check")
        client.getSession.mockRejectedValueOnce(new Error("offline"));
      if (failure === "logout")
        client.signOut.mockResolvedValueOnce({ error: { message: "failed" } });
      const { signOut, isSigningOut } = await import("./auth-service");
      await signOut("/");
      expect(client.getSession).toHaveBeenCalledOnce();
      expect(replace).toHaveBeenCalledExactlyOnceWith(
        "/auth/login?signOut=retry",
      );
      expect(isSigningOut()).toBe(true);
    },
  );
});
