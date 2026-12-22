import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import LoginPage from "./page";
const { signOut, login, params, useAuth } = vi.hoisted(() => ({
  signOut: vi.fn(),
  login: vi.fn(),
  params: vi.fn(),
  useAuth: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: params,
}));
vi.mock("~/hooks/use-auth", () => ({
  useAuth,
}));

test("offers a retry instead of redirecting or showing the login form on incomplete logout", async () => {
  params.mockReturnValue(new URLSearchParams("signOut=retry"));
  useAuth.mockReturnValue({ isAuthenticated: true, signOut });
  render(<LoginPage />);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "temporary account upgrade",
  );
  expect(screen.queryByLabelText(/Email or username/)).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Retry sign-out" }));
  expect(signOut).toHaveBeenCalledWith("/auth/login");
});

test("only offers resend for the current unverified sign-in", async () => {
  params.mockReturnValue(new URLSearchParams());
  useAuth.mockReturnValue({ isAuthenticated: false, login });
  login.mockResolvedValueOnce("invalid").mockResolvedValueOnce("unverified");
  const user = userEvent.setup();
  render(<LoginPage />);
  const resend = () =>
    screen.queryByRole("button", { name: "Resend verification email" });
  expect(resend()).toBeNull();
  const email = screen.getByLabelText("Email or username");
  await user.type(email, "sam@example.test");
  await user.type(screen.getByLabelText("Password"), "test-password");
  const submit = screen.getByRole("button", { name: "Sign In" });
  await user.click(submit);
  expect(resend()).toBeNull();
  await user.click(submit);
  expect(resend()).toBeInTheDocument();
  await user.clear(email);
  expect(resend()).toBeNull();
});
