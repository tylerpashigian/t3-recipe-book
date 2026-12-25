import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi } from "vitest";
import ResendVerification from "./resend-verification";
const send = vi.hoisted(() => vi.fn());
vi.mock("~/lib/auth-client", () => ({
  useSession: () => ({ data: null }),
  authClient: { sendVerificationEmail: send },
}));
test("resend preserves the return destination and handles throttling", async () => {
  window.history.replaceState(
    null,
    "",
    "/auth/login?callbackUrl=%2Frecipe%2Fcreate",
  );
  send
    .mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: { status: 429 } });
  const user = userEvent.setup();
  render(<ResendVerification />);
  await user.click(screen.getByText("Resend verification email"));
  await user.type(screen.getByLabelText("Account email"), "sam@example.test");
  const button = screen.getByRole("button", {
    name: "Request verification link",
  });
  await user.click(button);
  expect(send).toHaveBeenCalledWith({
    email: "sam@example.test",
    callbackURL: window.location.origin + "/recipe/create",
  });
  expect(await screen.findByRole("status")).toHaveTextContent(
    "If your account needs verification",
  );
  await user.click(button);
  expect(await screen.findByRole("status")).toHaveTextContent("Wait a minute");
});
