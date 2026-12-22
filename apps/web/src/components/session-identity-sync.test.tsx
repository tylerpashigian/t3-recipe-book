import { render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import SessionIdentitySync from "./session-identity-sync";

const auth = vi.hoisted(() => vi.fn());
vi.mock("~/hooks/use-auth", () => ({ useAuth: auth }));
vi.mock("~/service/auth-service", () => ({ isSigningOut: () => false }));
afterEach(() => vi.unstubAllGlobals());

test("discards personalized state only after a resolved identity change", () => {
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
