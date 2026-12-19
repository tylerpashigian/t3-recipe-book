import { expect, test } from "vitest";
import { createCaller } from "~/server/api/root";
import { prisma } from "~/server/db";
import { POST } from "./route";

function register() {
  return POST(
    new Request("http://localhost/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username: "sam", password: "test-password" }),
    }),
  );
}

test("limits registration and anonymous profile responses to public fields", async () => {
  const response = await register();
  expect(response.status).toBe(201);
  const { id } = await prisma.user.update({
    where: { username: "sam" },
    data: { email: "sam@example.com" },
  });
  expect(await response.json()).toEqual({ publicUser: { id, username: "sam" } });

  const caller = createCaller({ prisma, headers: new Headers(), session: null });
  const { user } = await caller.user.getUser({ id });
  expect(user).toEqual({ username: "sam", name: null, image: null });
});

test("keeps database errors out of duplicate registration responses", async () => {
  await register();
  const response = await register();
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ message: "Username unavailable" });
});
