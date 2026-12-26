import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import Upgrade from "./page";

vi.mock("~/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false, error: null }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

test("identifies unavailable addresses and clears the error on edit", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ email: null }))
      .mockResolvedValueOnce(Response.json({}, { status: 409 })),
  );
  const user = userEvent.setup();
  renderUpgrade();
  const input = await screen.findByLabelText(/email address/i);
  await user.type(input, "taken@example.com");
  await user.click(screen.getByRole("button", { name: /send verification/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("unavailable");
  expect(input).toHaveAttribute("aria-invalid", "true");
  await user.clear(input);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("resumes a pending code with a resend countdown and visible validation", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ email: "test@example.com", sentAt: new Date() }),
      )
      .mockResolvedValueOnce(Response.json({}, { status: 400 })),
  );
  const user = userEvent.setup();
  renderUpgrade();
  const input = await screen.findByLabelText(/eight-digit/i);
  expect(screen.getByRole("button", { name: /resend in/i })).toBeDisabled();
  await user.type(input, "12345678");
  await user.click(
    screen.getByRole("button", { name: /verify and continue/i }),
  );
  await waitFor(() => expect(input).toHaveAccessibleDescription(/incorrect/i));
});

function renderUpgrade() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Upgrade />
    </QueryClientProvider>,
  );
}

test("sends once, allows editing the address and handles expiry", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ email: null }))
    .mockResolvedValueOnce(
      Response.json({ email: "user@example.com", sentAt: new Date(0) }),
    )
    .mockResolvedValueOnce(Response.json({}, { status: 401 }));
  vi.stubGlobal("fetch", fetcher);
  const user = userEvent.setup();
  renderUpgrade();
  await user.type(
    await screen.findByLabelText(/email address/i),
    "user@example.com",
  );
  await user.click(screen.getByText("Send verification code"));
  expect(await screen.findByText("Resend code")).toBeEnabled();
  await user.click(screen.getByText("Change email"));
  expect(screen.getByLabelText(/email address/i)).toHaveValue(
    "user@example.com",
  );
  await user.click(screen.getByText("Send verification code"));
  expect(await screen.findByRole("alert")).toHaveTextContent("expired");
  expect(fetcher).toHaveBeenCalledTimes(3);
});
