import { afterAll, beforeAll, beforeEach, inject, vi } from "vitest";
import { prisma } from "~/server/db";

// Override the URL before any application imports can initialize Prisma.
vi.hoisted(() => {
  const url = inject("databaseUrl");
  if (!url || new URL(url).pathname !== "/recipe_test") {
    throw new Error("Missing Testcontainers database");
  }
  vi.stubEnv("DATABASE_URL", url);
  vi.stubEnv("SKIP_ENV_VALIDATION", "1");
});

// Direct callers provide their own session and run outside a Next.js request.
vi.mock("~/server/auth/config", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));

beforeAll(async () => {
  const [connection] = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database() AS name
  `;
  if (connection?.name !== "recipe_test") {
    throw new Error("Refusing to reset a non-test database");
  }
});

beforeEach(async () => {
  // Cascades cover child rows and join tables. Leave Prisma's migration history intact.
  await prisma.$executeRaw`TRUNCATE "User", "Recipe", "Ingredient", "RecipeCategory",
    "VerificationToken", "RecipeImportRateLimit" CASCADE`;
});

afterAll(async () => {
  await prisma.$disconnect();
});
