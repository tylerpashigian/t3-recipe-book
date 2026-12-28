import { render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import SessionIdentitySync from "./session-identity-sync";

const segment = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useSelectedLayoutSegment: segment }));
const auth = vi.hoisted(() => vi.fn());
vi.mock("~/hooks/use-auth", () => ({ useAuth: auth }));
vi.mock("~/service/auth-service", () => ({ isSigningOut: () => false }));
afterEach(() => vi.unstubAllGlobals());

function mockReload() {
  const reload = vi.fn();
  vi.stubGlobal(
    "window",
    new Proxy(window, {
      get(target, key): unknown {
        return key === "location"
          ? { reload, pathname: "/" }
          : Reflect.get(target, key, target);
      },
    }),
  );
  return reload;
}

test("discards personalized state only after a resolved identity change", () => {
  const reload = mockReload();
  auth.mockReturnValue({ isPending: true });
  const { rerender } = render(<SessionIdentitySync />);
  auth.mockReturnValue({ user: { id: "first" } });
  rerender(<SessionIdentitySync />);
  auth.mockReturnValue({ error: new Error("offline") });
  rerender(<SessionIdentitySync />);
  expect(reload).not.toHaveBeenCalled();
  auth.mockReturnValue({ user: { id: "second" } });
  rerender(<SessionIdentitySync />);
  expect(reload).toHaveBeenCalledTimes(1);
});

test("leaves protected session expiry navigation to AuthGuard", () => {
  const reload = mockReload();
  segment.mockReturnValueOnce("(protected)").mockReturnValueOnce("(protected)");
  auth.mockReturnValue({ user: { id: "first" } });
  const { rerender } = render(<SessionIdentitySync />);
  auth.mockReturnValue({ user: null });
  rerender(<SessionIdentitySync />);
  expect(reload).not.toHaveBeenCalled();
});
