import { renderHook } from "@testing-library/react";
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
    { data, error: new Error("offline") },
  ]) {
    useSession.mockReturnValue({ ...state, isPending: false });
    rerender();
    expect(result.current).toMatchObject({ user: null, session: null });
  }
  useSession.mockReturnValue({ data, isPending: false });
  rerender();
  expect(result.current.user).toEqual(user);
});
