import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import Verified from "./page";

const { getSession, redirect } = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn(() => {
    throw new Error("redirect");
  }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ headers: () => new Headers() }));
vi.mock("~/server/auth/server", () => ({
  betterAuthServer: { api: { getSession } },
}));

test("verified signed-out users go straight to login with their return destination", async () => {
  getSession.mockResolvedValue(null);
  await expect(
    Verified({
      searchParams: Promise.resolve({
        result: "verified",
        callbackUrl: "/recipe/create",
      }),
    }),
  ).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenCalledWith(
    "/auth/login?callbackUrl=%2Frecipe%2Fcreate&verified=1",
  );
});

test("verification offers switching instead of changing the active account", async () => {
  getSession.mockResolvedValue({ user: { email: "other@example.com" } });
  render(
    await Verified({ searchParams: Promise.resolve({ result: "verified" }) }),
  );
  expect(screen.getByText("other@example.com")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /switch accounts/i }),
  ).toBeEnabled();
});

test.each([
  ["TOKEN_EXPIRED", "Verification link expired"],
  ["INVALID_TOKEN", "Invalid verification link"],
])("handles %s even when a success flag is present", async (error, title) => {
  getSession.mockResolvedValue(null);
  render(
    await Verified({
      searchParams: Promise.resolve({ result: "verified", error }),
    }),
  );
  expect(screen.getByText(title)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/auth/login",
  );
});

test("discards ambiguous verification destinations", async () => {
  getSession.mockResolvedValue(null);
  await expect(
    Verified({
      searchParams: Promise.resolve({
        result: "verified",
        callbackUrl: ["/recipe/create", "/other"],
      }),
    }),
  ).rejects.toThrow("redirect");
  expect(redirect).toHaveBeenLastCalledWith("/auth/login?verified=1");
});
