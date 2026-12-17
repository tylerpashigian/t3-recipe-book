import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  const postgres = await new PostgreSqlContainer("postgres:16")
    .withDatabase("recipe_test")
    .withPassword(randomUUID())
    .start();

  const stop = async () => {
    await postgres.stop();
  };

  try {
    const databaseUrl = postgres.getConnectionUri();
    execSync("prisma migrate deploy", {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: ["ignore", "pipe", "inherit"],
    });
    project.provide("databaseUrl", databaseUrl);
    return stop;
  } catch (error) {
    await stop();
    throw error;
  }
}
