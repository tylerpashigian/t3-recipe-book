import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import Navbar from "./navbar";
import { AuthShowcase } from "./auth-showcase";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

test("the sign-in link closes the drawer and preserves the full return URL", () => {
  window.history.replaceState(null, "", "/recipe/tea?tag=a&tag=b#steps");
  const close = vi.fn();
  render(
    <AuthShowcase
      session={null}
      isPending={false}
      hasError={false}
      onRetry={vi.fn()}
      onClose={close}
    />,
  );
  const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Sign in" });
  expect(link.pathname).toBe("/auth/login");
  expect(getLoginRedirectUrl(link.href)).toBe(window.location.href);
  link.addEventListener("click", (event) => event.preventDefault());
  link.click();
  expect(close).toHaveBeenCalledOnce();
});

const auth = vi.hoisted(() => vi.fn());
vi.mock("~/hooks/use-auth", () => ({ useAuth: auth }));

test("the drawer opens while checking the session and offers retry after failure", () => {
  const refetchSession = vi.fn();
  auth.mockReturnValue({ session: null, isPending: true, refetchSession });
  const { rerender } = render(<Navbar />);
  fireEvent.click(screen.getByRole("button", { name: "Toggle user menu" }));
  expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
  expect(screen.queryByText("Sign in")).toBeNull();

  auth.mockReturnValue({
    session: null,
    isPending: false,
    error: new Error(),
    refetchSession,
  });
  rerender(<Navbar />);
  expect(screen.getByRole("alert")).toHaveTextContent("check your session");
  expect(screen.queryByText("Sign in")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(refetchSession).toHaveBeenCalledOnce();
  auth.mockReturnValue({
    session: null,
    isPending: false,
    error: null,
    isRefetching: true,
    refetchSession,
  });
  rerender(<Navbar />);
  expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
  expect(screen.queryByText("Sign in")).toBeNull();

  auth.mockReturnValue({ session: null, isPending: false, refetchSession });
  rerender(<Navbar />);
  expect(screen.getByRole("link", { name: "Sign in" })).toBeVisible();
});
