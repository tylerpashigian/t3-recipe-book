import { describe, expect, it, vi } from "vitest";
import { requireUser } from "./require-user";
import { auth } from "./session";

vi.mock("server-only", () => ({}));
vi.mock("./session", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(url);
  },
}));

describe("requireUser", () => {
  it("redirects when session validation fails even after middleware", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null);
    await expect(requireUser("/recipe/create")).rejects.toThrow(
      "/auth/login?callbackUrl=%2Frecipe%2Fcreate",
    );
  });

  it("returns the verified user", async () => {
    const user = { id: "viewer" };
    vi.mocked(auth).mockResolvedValueOnce({
      user,
      expires: new Date(Date.now() + 60000).toISOString(),
    });
    await expect(requireUser("/recipe/create")).resolves.toEqual(user);
  });
});
