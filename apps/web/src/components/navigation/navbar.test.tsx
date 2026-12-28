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
      onSignOut={vi.fn()}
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

test("sign-out closes the drawer immediately and prevents reopening during session cleanup", () => {
  const signOut = vi.fn();
  const session = {
    user: { id: "viewer", name: "Test user", email: "viewer@example.test" },
  };
  auth.mockReturnValue({ session, signOut });
  const { rerender } = render(<Navbar />);
  const trigger = screen.getByRole("button", { name: "Toggle user menu" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(signOut).toHaveBeenCalledWith("/");
  expect(trigger).toHaveAttribute("aria-expanded", "false");

  for (const isRefetching of [true, false]) {
    auth.mockReturnValue({ session: null, isSigningOut: true, isRefetching });
    rerender(<Navbar />);
    expect(trigger).toBeDisabled();
    expect(screen.queryByText("Join the Forked Community")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  }

  // A failed logout leaves the user able to retry.
  auth.mockReturnValue({ session, signOut, isSigningOut: false });
  rerender(<Navbar />);
  fireEvent.click(trigger);
  expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
});

test("a returning user's open drawer replaces the skeleton with their profile", () => {
  auth.mockReturnValue({ session: null, isPending: true });
  const { rerender } = render(<Navbar />);
  fireEvent.click(screen.getByRole("button", { name: "Toggle user menu" }));
  const drawer = screen.getByRole("dialog");
  expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
  expect(screen.queryByText("Create Recipe")).toBeNull();

  const session = {
    user: { id: "viewer", name: "Test user", email: "viewer@example.test" },
  };
  auth.mockReturnValue({ session, isPending: false });
  rerender(<Navbar />);
  expect(screen.getByRole("dialog")).toBe(drawer);
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.getByText("Test user")).toBeVisible();
  expect(screen.getByRole("link", { name: "View Profile" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
});
