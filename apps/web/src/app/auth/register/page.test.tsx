import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import Register from "./page";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  push: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("~/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false, error: null }),
  authClient: { signUp: { email: mocks.signUp } },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("react-hot-toast", () => ({ default: mocks }));

beforeEach(() => {
  vi.clearAllMocks();
});

async function submit(name?: string) {
  const user = userEvent.setup();
  render(<Register />);
  if (name) await user.type(screen.getByLabelText(/display name/i), name);
  await user.type(screen.getByLabelText(/^email$/i), "cook@example.com");
  await user.type(screen.getByLabelText(/^password$/i), "test-password");
  await user.type(screen.getByLabelText(/confirm password/i), "test-password");
  await user.click(screen.getByRole("button", { name: "Create" }));
}

test("registers once and directs the user to sign in after verification", async () => {
  mocks.signUp.mockResolvedValueOnce({ error: null });
  await submit();
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/auth/login"));
  expect(mocks.signUp).toHaveBeenCalledExactlyOnceWith({
    email: "cook@example.com",
    name: "Anonymous",
    password: "test-password",
    callbackURL: "/auth/verified",
  });
  expect(mocks.success).toHaveBeenCalledWith(
    expect.stringContaining("verification link"),
  );
});

test.each([400, 500, 0])(
  "keeps registration open after failure %i",
  async (status) => {
    if (status) mocks.signUp.mockResolvedValueOnce({ error: { status } });
    else mocks.signUp.mockRejectedValueOnce(new Error("offline"));
    await submit();
    await waitFor(() =>
      expect(mocks.error).toHaveBeenCalledWith(
        expect.stringContaining(
          status === 400 ? "Check your details" : "another verification email",
        ),
      ),
    );
    expect(mocks.push).not.toHaveBeenCalled();
  },
);

test("uses the chosen public name independently of the email", async () => {
  mocks.signUp.mockResolvedValueOnce({ error: null });
  await submit("  Chef T  ");
  expect(mocks.signUp).toHaveBeenCalledWith(
    expect.objectContaining({ name: "Chef T" }),
  );
});

test("links the display name to help and validation feedback", async () => {
  const user = userEvent.setup();
  render(<Register />);
  const input = screen.getByLabelText(/display name/i);
  await user.type(input, "user@");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(
    /Shown on your profile.*Choose a public name/,
  );
  await user.clear(input);
  expect(input).toHaveAttribute("aria-invalid", "false");
});
