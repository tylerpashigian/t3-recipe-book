import { act, renderHook } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { useAuth } from "./use-auth";

const useSession = vi.hoisted(() => vi.fn());
vi.mock("~/lib/auth-client", () => ({ useSession }));

test("only exposes a resolved, verified identity", () => {
  const user = { id: "viewer", emailVerified: true };
  const data = { user };
  useSession.mockReturnValue({ data, isPending: true });
  const { result, rerender } = renderHook(useAuth);
  expect(result.current).toMatchObject({
    user: null,
    session: null,
    isPending: true,
  });
  for (const state of [
    { data: null },
    { data: { user: { ...user, emailVerified: false } } },
    { data, error: { status: 401 } },
  ]) {
    useSession.mockReturnValue({ ...state, isPending: false });
    rerender();
    expect(result.current).toMatchObject({ user: null, session: null });
  }
  useSession.mockReturnValue({ data, isPending: false });
  rerender();
  expect(result.current.user).toEqual(user);
  const error = new Error("offline");
  useSession.mockReturnValue({ data, isPending: false, error });
  rerender();
  expect(result.current).toMatchObject({ user, session: data, error });
});

const logout = vi.hoisted(() => vi.fn());
const notify = vi.hoisted(() => vi.fn());
vi.mock("~/service/auth-service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/service/auth-service")>()),
  signOut: logout,
}));
vi.mock("react-hot-toast", () => ({ default: { error: notify } }));

test("keeps sign-out pending until navigation and allows retry on failure", async () => {
  useSession.mockReturnValue({ data: null, isPending: false });
  const { result } = renderHook(useAuth);
  expect(result.current.isSigningOut).toBe(false);
  logout.mockRejectedValueOnce(new Error("Sign-out failed"));
  await act(async () => {
    await result.current.signOut("/auth/login");
  });
  expect(notify).toHaveBeenCalledWith("Sign-out failed");
  expect(result.current.isSigningOut).toBe(false);
  await act(async () => {
    await result.current.signOut("/auth/login");
  });
  expect(logout).toHaveBeenCalledWith("/auth/login");
  expect(result.current.isSigningOut).toBe(true);
});
