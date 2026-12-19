import { expect, test, vi } from "vitest";
import { createCaller } from "~/server/api/root";
import { prisma } from "~/server/db";
import { hashPassword } from "~/utils/conversions";
import { betterAuthServer } from "./server";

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
        "x-forwarded-for": "127.0.0.1",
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
  const log = vi.spyOn(console, "info");
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(200);
  const code = String(
    log.mock.calls.find((args) => args[0] === "Local upgrade code")?.[2],
  );
  log.mockRestore();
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
  const legacy = await call("get-session", undefined, "authjs.session-token=obsolete");
  expect(await legacy.json()).toBeNull();
  const start = await call("upgrade/start", { username, password });
  const cookie = cookieFor(start, "forked-upgrade");
  expect((await call("upgrade/status", undefined, cookie)).status).toBe(200);
  await prisma.authUpgrade.update({
    where: { userId: user.id },
    data: { expiresAt: new Date(0) },
  });
  expect((await call("upgrade/send", { email }, cookie)).status).toBe(401);
  const retry = await call("upgrade/start", { username, password });
  const fresh = cookieFor(retry, "forked-upgrade");
  expect((await call("upgrade/cancel", {}, fresh)).status).toBe(200);
  expect((await call("upgrade/status", undefined, fresh)).status).toBe(401);
  expect(await prisma.authUpgrade.count()).toBe(0);
  expect(await prisma.session.count()).toBe(0);
});
