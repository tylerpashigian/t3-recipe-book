import { render, screen } from "@testing-library/react";
import { expect, test, vi, afterEach } from "vitest";
import ToastWrapper from "./ToastWrapper";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows verification feedback once and preserves the login destination", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  window.history.replaceState(
    null,
    "",
    "/auth/login?callbackUrl=%2Frecipe%2Fcreate&verified=1",
  );
  render(<ToastWrapper />);
  expect(
    await screen.findByText("Email verified. Sign in to continue."),
  ).toBeInTheDocument();
  expect(window.location.search).toBe("?callbackUrl=%2Frecipe%2Fcreate");
});
