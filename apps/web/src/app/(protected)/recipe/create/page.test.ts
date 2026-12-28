import { expect, test, vi } from "vitest";
import CreateRecipe from "./page";
const auth = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("~/server/auth/session", () => ({ auth }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));
vi.mock("./create-recipe-form", () => ({ default: () => null }));

test("redirects before rendering and preserves repeated search parameters", async () => {
  auth.mockResolvedValue(null);
  await expect(
    CreateRecipe({ searchParams: Promise.resolve({ tag: ["a", "b"] }) }),
  ).rejects.toThrow(
    "/auth/login?callbackUrl=%2Frecipe%2Fcreate%3Ftag%3Da%26tag%3Db",
  );
});

test("passes the authenticated user to the form", async () => {
  auth.mockResolvedValue({ user: { id: "viewer" } });
  const form = await CreateRecipe({ searchParams: Promise.resolve({}) });
  expect(form.props).toEqual({ userId: "viewer" });
});
