import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AuthShowcase } from "./navbar";
import { getLoginRedirectUrl } from "~/utils/login-redirect";

test("the sign-in link closes the drawer and preserves the full return URL", () => {
  window.history.replaceState(null, "", "/recipe/tea?tag=a&tag=b#steps");
  const close = vi.fn();
  render(<AuthShowcase session={null} setIsDrawerOpen={close} />);
  const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Sign in" });
  expect(link.pathname).toBe("/auth/login");
  expect(getLoginRedirectUrl(link.href)).toBe(window.location.href);
  link.addEventListener("click", (event) => event.preventDefault());
  link.click();
  expect(close).toHaveBeenCalledWith(false);
});
