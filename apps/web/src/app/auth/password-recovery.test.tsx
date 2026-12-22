import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import PasswordRecovery from "./password-recovery";
import ResetPassword from "./reset-password/page";

const client = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("~/lib/auth-client", () => ({
  authClient: client,
  useSession: () => ({ data: null, isPending: false, error: null }),
}));

test("requests a reset with a generic confirmation", async () => {
  client.requestPasswordReset.mockResolvedValueOnce({ error: null });
  const user = userEvent.setup();
  render(<PasswordRecovery />);
  await user.type(screen.getByLabelText("Email address"), "cook@example.com");
  await user.click(screen.getByText("Send reset link"));
  expect(await screen.findByRole("status")).toHaveTextContent(
    "If that address",
  );
  expect(client.requestPasswordReset).toHaveBeenCalledWith({
    email: "cook@example.com",
    redirectTo: "/auth/reset-password",
  });
});

test("rejects mismatched passwords locally and handles an expired reset link", async () => {
  client.resetPassword.mockResolvedValueOnce({
    error: { code: "INVALID_TOKEN" },
  });
  const user = userEvent.setup();
  render(<PasswordRecovery token="test-token" />);
  await user.type(screen.getByLabelText(/^New password/), "test-password");
  const confirm = screen.getByLabelText("Confirm new password");
  await user.type(confirm, "different");
  await user.click(screen.getByText("Update password"));
  expect(await screen.findByRole("alert")).toHaveTextContent("don’t match");
  expect(client.resetPassword).not.toHaveBeenCalled();
  await user.clear(confirm);
  await user.type(confirm, "test-password");
  await user.click(screen.getByText("Update password"));
  expect(await screen.findByRole("alert")).toHaveTextContent("expired");
  expect(client.resetPassword).toHaveBeenCalledWith({
    token: "test-token",
    newPassword: "test-password",
  });
});

test("rejects repeated reset tokens instead of selecting one", async () => {
  render(
    await ResetPassword({
      searchParams: Promise.resolve({ token: ["first", "second"] }),
    }),
  );
  expect(screen.getByRole("alert")).toHaveTextContent("invalid or expired");
  expect(
    screen.getByRole("link", { name: "Request another link" }),
  ).toHaveAttribute("href", "/auth/forgot-password");
});
