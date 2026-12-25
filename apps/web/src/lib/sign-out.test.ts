import { afterEach, beforeEach, expect, test, vi } from "vitest";

const client = vi.hoisted(() => ({ signOut: vi.fn(), getSession: vi.fn() }));
vi.mock("./auth-client", () => ({ authClient: client }));
const replace = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  vi.stubGlobal("window", { location: { replace } });
  client.signOut.mockResolvedValue({ data: { success: true }, error: null });
  client.getSession.mockResolvedValue({ data: null, error: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test("does not redirect or keep the navigation lock after a failed logout", async () => {
  const { signOut, isSigningOut } = await import("./sign-out");
  client.signOut.mockResolvedValueOnce({ error: { message: "failed" } });
  await expect(signOut("/")).rejects.toThrow("confirm sign-out");
  expect(isSigningOut()).toBe(false);
  expect(replace).not.toHaveBeenCalled();
  expect(client.getSession).not.toHaveBeenCalled();
});

test("stays on the page if the server still has a session", async () => {
  const { signOut } = await import("./sign-out");
  client.getSession.mockResolvedValueOnce({
    data: { user: { id: "existing" } },
  });
  await expect(signOut("/")).rejects.toThrow();
  expect(replace).not.toHaveBeenCalled();
});

test("cancels the upgrade and signs out once before replacing the page", async () => {
  const cancel = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", cancel);
  const { signOut, isSigningOut } = await import("./sign-out");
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

test("does not report success when ordinary logout fails to cancel an upgrade", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
  const { signOut, isSigningOut } = await import("./sign-out");
  await expect(signOut("/")).rejects.toThrow("confirm sign-out");
  expect(client.signOut).toHaveBeenCalledOnce();
  expect(replace).not.toHaveBeenCalled();
  expect(isSigningOut()).toBe(false);
});
