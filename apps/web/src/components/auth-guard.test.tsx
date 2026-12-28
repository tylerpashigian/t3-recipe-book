import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@forked/ui/alert-dialog";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import ProtectedLayout from "~/app/(protected)/layout";

const session = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
vi.mock("~/lib/auth-client", () => ({ useSession: session }));
vi.mock("~/utils/client-login-redirect", () => ({ redirectToLogin: redirect }));

const page = <ProtectedLayout>Private content</ProtectedLayout>;
const verified = {
  data: { user: { id: "viewer", emailVerified: true } },
  isPending: false,
};
beforeEach(() => {
  vi.clearAllMocks();
});

test("waits for a verified session before mounting protected children", () => {
  session.mockReturnValue({ isPending: true });
  const { rerender } = render(page);
  expect(screen.getByRole("status")).toHaveTextContent("Checking");
  expect(screen.queryByText("Private content")).toBeNull();
  expect(redirect).not.toHaveBeenCalled();
  session.mockReturnValue(verified);
  rerender(<ProtectedLayout>Private content</ProtectedLayout>);
  expect(screen.getByText("Private content")).toBeInTheDocument();
  expect(redirect).not.toHaveBeenCalled();
});

test("a guard mounted mid-retry waits for fresh data before showing protected content", () => {
  session.mockReturnValue({ ...verified, isRefetching: true });
  const { rerender } = render(page);
  expect(screen.queryByText("Private content")).toBeNull();
  expect(redirect).not.toHaveBeenCalled();
  session.mockReturnValue({
    data: null,
    isPending: false,
    isRefetching: false,
  });
  rerender(<ProtectedLayout>Private content</ProtectedLayout>);
  expect(screen.queryByText("Private content")).toBeNull();
  expect(redirect).toHaveBeenCalledOnce();
});

test.each([null, { user: { emailVerified: false } }])(
  "redirects without mounting children for an anonymous or unverified session (%o)",
  (data) => {
    session.mockReturnValue({ data, isPending: false });
    render(page);
    expect(screen.queryByText("Private content")).toBeNull();
    expect(redirect).toHaveBeenCalledOnce();
  },
);

test("hides protected content immediately when an active session expires", () => {
  session.mockReturnValue(verified);
  const { rerender } = render(page);
  expect(screen.getByText("Private content")).toBeInTheDocument();
  session.mockReturnValue({ data: null, isPending: false });
  rerender(<ProtectedLayout>Private content</ProtectedLayout>);
  expect(screen.queryByText("Private content")).toBeNull();
  expect(redirect).toHaveBeenCalledOnce();
});

test("offers a session retry without redirecting or displaying stale content on network errors", async () => {
  const refetch = vi.fn();
  session.mockReturnValue({
    ...verified,
    error: new Error("offline"),
    refetch,
  });
  render(page);
  expect(screen.getByRole("alertdialog")).toHaveTextContent("session");
  expect(screen.queryByText("Private content")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(refetch).toHaveBeenCalledOnce();
  expect(redirect).not.toHaveBeenCalled();
});

function draft() {
  return (
    <ProtectedLayout>
      <input aria-label="Recipe" />
    </ProtectedLayout>
  );
}

test("blocks draft interaction through retry until the same user is verified", async () => {
  session.mockReturnValue(verified);
  const { rerender } = render(draft());
  const input = screen.getByRole("textbox");
  await userEvent.type(input, "Soup");
  session.mockReturnValue({ ...verified, isRefetching: true });
  rerender(draft());
  expect(input).toBeVisible();
  session.mockReturnValue({ ...verified, error: new Error("offline") });
  rerender(draft());
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  session.mockReturnValue({ ...verified, isRefetching: true });
  rerender(draft());
  expect(screen.getByRole("button")).toBeDisabled();
  expect(screen.queryByRole("textbox")).toBeNull();
  session.mockReturnValue(verified);
  rerender(draft());
  expect(screen.getByRole("textbox")).toHaveValue("Soup");
  expect(input).toBeInTheDocument();
  expect(redirect).not.toHaveBeenCalled();
});

test.each([
  { data: null, error: { status: 401 } },
  { data: null, error: null },
  { data: { user: { id: "other", emailVerified: true } }, error: null },
])("discards a hidden draft when recovery resolves to %o", (result) => {
  session.mockReturnValue(verified);
  const { rerender } = render(draft());
  const input = screen.getByRole("textbox");
  session.mockReturnValue({ ...verified, error: new Error("offline") });
  rerender(draft());
  session.mockReturnValue({ ...result, isPending: false });
  rerender(draft());
  expect(input).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(redirect).toHaveBeenCalledTimes(result.data ? 0 : 1);
});

test("recovery takes focus over an open confirmation and cannot be dismissed with Escape", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  function view() {
    return (
      <ProtectedLayout>
        <AlertDialog open>
          <AlertDialogContent>
            <AlertDialogTitle>Replace draft?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm recipe import
            </AlertDialogDescription>
            <AlertDialogCancel onClick={confirm}>
              Keep editing
            </AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      </ProtectedLayout>
    );
  }
  session.mockReturnValue(verified);
  const { rerender } = render(view());
  const original = screen.getByRole("button", { name: "Keep editing" });
  expect(original).toHaveFocus();
  session.mockReturnValue({ ...verified, error: new Error("offline") });
  rerender(view());
  const retry = screen.getByRole("button", { name: "Try again" });
  expect(retry).toHaveFocus();
  await user.keyboard("{Escape}{Tab}");
  expect(retry).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Keep editing" })).toBeNull();
  expect(confirm).not.toHaveBeenCalled();
  session.mockReturnValue(verified);
  rerender(view());
  await waitFor(() => expect(original).toHaveFocus());
});
