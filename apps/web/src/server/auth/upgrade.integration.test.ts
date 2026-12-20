import { beforeEach, expect, test, vi } from "vitest";
import { createCaller } from "~/server/api/root";
import { prisma } from "~/server/db";
import { hashPassword } from "~/utils/conversions";
import { betterAuthServer } from "./server";

const { send } = vi.hoisted(() => ({
  send: vi
    .fn<
      (email: {
        text: string;
        html: string;
        to: string;
      }) => Promise<{ data: { id: string } | null; error: unknown }>
    >()
    .mockResolvedValue({ data: { id: "test" }, error: null }),
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
// Each flow gets its own IP to isolate Better Auth rate-limit buckets.
let client = 0;
beforeEach(() => {
  client++;
});
const origin = "http://localhost:3000";
const username = "legacy@example.com";
const password = "abc123";
const email = "updated@example.com";
function call(path: string, body?: Record<string, string>, cookie = "") {
  return betterAuthServer.handler(
    new Request(origin + "/api/auth/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        origin,
        cookie,
        "content-type": "application/json",
        "x-forwarded-for": `192.0.2.${client}`,
      },
      body: JSON.stringify(body),
    }),
  );
}
function cookieFor(response: Response, name: string) {
  return (
    response.headers
      .getSetCookie()
      .find((item) => item.startsWith(name + "="))
      ?.split(";")[0] ?? ""
  );
}

test("upgrades a six-character legacy password without exposing a session before verification", async () => {
  const { id } = await prisma.user.create({
    data: { username, password: hashPassword(password) },
  });
  const caller = createCaller({
    prisma,
    headers: new Headers(),
    session: null,
  });
  expect((await caller.user.getUser({ id })).user).toEqual({
    username,
    name: null,
    image: null,
  });
  expect(
    (await call("upgrade/start", { username, password: "wrong" })).status,
  ).toBe(401);
  const start = await call("upgrade/start", { username, password });
  const cookie = cookieFor(start, "forked-upgrade");
  expect(cookie).toBeTruthy();
  expect(
    await (await call("get-session", undefined, cookie)).json(),
  ).toBeNull();
  expect((await call("upgrade/send", { email })).status).toBe(401);
  await prisma.user.create({ data: { email: "taken@example.com" } });
  expect(
    (await call("upgrade/send", { email: "Taken@example.com" }, cookie)).status,
  ).toBe(409);
  send.mockResolvedValueOnce({ data: null, error: { message: "rejected" } });
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(503);
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(200);
  const delivered = send.mock.calls.at(-1)?.[0];
  expect(delivered?.to).toBe(email);
  const code = delivered?.text.match(/\b[0-9]{8}\b/)?.[0] ?? "";
  expect(delivered?.html).toContain(code);
  await prisma.authUpgrade.update({
    where: { userId: id },
    data: { sentAt: new Date(Date.now() - 61000) },
  });
  send.mockResolvedValueOnce({ data: null, error: { message: "rejected" } });
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(503);
  // The previous code should still work when delivery of a replacement fails.
  expect(
    (await call("upgrade/confirm", { code: "00000000" }, cookie)).status,
  ).toBe(400);
  expect(await prisma.session.count()).toBe(0);
  const confirmed = await call("upgrade/confirm", { code }, cookie);
  expect(confirmed.status).toBe(200);
  const session = cookieFor(confirmed, "better-auth.session_token");
  expect(
    await (await call("get-session", undefined, session)).json(),
  ).toMatchObject({ user: { id, email, emailVerified: true } });
  expect((await call("upgrade/confirm", { code }, cookie)).status).toBe(401);
  const migrated = await prisma.user.findUniqueOrThrow({ where: { id } });
  expect(migrated.legacyAuthMigratedAt).toBeInstanceOf(Date);
  expect(migrated).toMatchObject({
    password: null,
  });
  expect((await call("upgrade/start", { username, password })).status).toBe(
    401,
  );
  expect((await call("sign-in/email", { email, password })).status).toBe(200);
});

test("requires email verification before granting a new session", async () => {
  const data = { email, password: "new-password", name: "New" };
  expect((await call("sign-up/email", data)).ok).toBe(true);
  expect((await call("sign-in/email", data)).status).toBe(403);
  expect(await prisma.session.count()).toBe(0);
});

test("starts Google OAuth with the existing callback path", async () => {
  const response = await call("sign-in/social", {
    provider: "google",
    callbackURL: "/",
  });
  const result = (await response.json()) as { url: string };
  expect(new URL(result.url).searchParams.get("redirect_uri")).toBe(
    origin + "/api/auth/callback/google",
  );
});

test("rejects expired and cancelled challenges and ignores NextAuth cookies", async () => {
  const user = await prisma.user.create({
    data: { username, password: hashPassword(password) },
  });
  const legacy = await call(
    "get-session",
    undefined,
    "authjs.session-token=obsolete",
  );
  expect(await legacy.json()).toBeNull();
  const start = await call("upgrade/start", { username, password });
  const cookie = cookieFor(start, "forked-upgrade");
  expect((await call("upgrade/status", undefined, cookie)).status).toBe(200);
  await prisma.authUpgrade.update({
    where: { userId: user.id },
    data: { expiresAt: new Date(0) },
  });
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(401);
  expect(await prisma.authUpgrade.count()).toBe(0);
  const retry = await call("upgrade/start", { username, password });
  const fresh = cookieFor(retry, "forked-upgrade");
  expect((await call("upgrade/cancel", {}, fresh)).status).toBe(200);
  expect((await call("upgrade/status", undefined, fresh)).status).toBe(401);
  expect(await prisma.authUpgrade.count()).toBe(0);
  expect(await prisma.session.count()).toBe(0);
});

test("delivers one-time recovery links only for verified credentials and revokes sessions", async () => {
  const redirectTo = "/auth/reset-password";
  send.mockClear();
  await prisma.user.create({
    data: {
      email: "old@example.com",
      username,
      password: hashPassword(password),
    },
  });
  await prisma.user.create({
    data: {
      email: "google@example.com",
      isEmailVerified: true,
      accounts: { create: { providerId: "google", accountId: "test-google" } },
    },
  });
  for (const address of [
    "unknown@example.com",
    "old@example.com",
    "google@example.com",
  ]) {
    expect(
      (await call("request-password-reset", { email: address, redirectTo })).ok,
    ).toBe(true);
  }
  expect(send).not.toHaveBeenCalled();
  const data = { email, password: "old-password", name: "Sam" };
  await call("sign-up/email", data);
  const link = send.mock.calls
    .at(-1)?.[0]
    .text.match(/https?:[^\s<>\]]+verify-email[^\s<>\]]+/)?.[0];
  expect(link).toBeTruthy();
  await betterAuthServer.handler(new Request(link!));
  const signedIn = await call("sign-in/email", data);
  expect(signedIn.status).toBe(200);
  expect(await prisma.session.count()).toBe(1);
  client++; // A separate browser requests the reset after the three throttled cases.
  expect((await call("request-password-reset", { email, redirectTo })).ok).toBe(
    true,
  );
  const token =
    send.mock.calls
      .at(-1)?.[0]
      .text.match(/reset-password\/([a-zA-Z0-9_-]+)/)?.[1] ?? "";
  expect(token).toBeTruthy();
  const reset = { token, newPassword: "fresh-password" };
  expect((await call("reset-password", reset)).ok).toBe(true);
  expect(await prisma.session.count()).toBe(0);
  expect((await call("reset-password", reset)).ok).toBe(false);
  expect(
    (await call("sign-in/email", { email, password: reset.newPassword }))
      .status,
  ).toBe(200);
});

test.each([true, false])(
  "verification preserves the browser identity after sign-out = %s",
  async (logout) => {
    const first = "person+test2@example.com",
      second = "person+newtest@example.com";
    const credentials = {
      email: first,
      password: "example-password",
      name: "A",
    };
    await call("sign-up/email", credentials);
    await prisma.user.update({
      where: { email: first },
      data: { isEmailVerified: true },
    });
    const session = cookieFor(
      await call("sign-in/email", credentials),
      "better-auth.session_token",
    );
    expect(session).toBeTruthy();
    if (logout) expect((await call("sign-out", {}, session)).ok).toBe(true);
    expect(
      (
        await call("sign-up/email", {
          ...credentials,
          email: second,
          callbackURL: "/auth/verified",
        })
      ).ok,
    ).toBe(true);
    const link = send.mock.calls
      .at(-1)?.[0]
      .text.match(/https?:[^\s<>\]]+verify-email[^\s<>\]]+/)?.[0];
    if (!link) throw new Error("Missing verification link");
    const result = await betterAuthServer.handler(
      new Request(link, { headers: { cookie: session } }),
    );
    expect(result.headers.get("location")).toContain(
      "/auth/verified?result=verified",
    );
    expect(cookieFor(result, "better-auth.session_token")).toBe("");
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { email: second } }))
        .isEmailVerified,
    ).toBe(true);
    // Deliberately replay the old cookie to verify server-side revocation.
    const current: unknown = await (
      await call("get-session", undefined, session)
    ).json();
    if (logout) expect(current).toBeNull();
    else expect(current).toMatchObject({ user: { email: first } });
  },
  15000,
);

test("persists and enforces the reset quota in PostgreSQL", async () => {
  for (let i = 0; i < 3; i++) {
    expect((await call("request-password-reset", { email })).ok).toBe(true);
  }
  expect(await prisma.rateLimit.count({ where: { count: 3 } })).toBe(1);
  expect((await call("request-password-reset", { email })).status).toBe(429);
});
