import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    name: "integration",
    include: ["src/**/*.integration.test.ts"],
    environment: "node",
    fileParallelism: false,
    silent: "passed-only",
    globalSetup: "./tests/integration/postgres.ts",
    setupFiles: ["./tests/integration/setup.ts"],
  },
});
