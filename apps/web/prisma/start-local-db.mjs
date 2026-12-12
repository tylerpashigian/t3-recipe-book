import { spawn, spawnSync } from "node:child_process";
import { createConnection } from "node:net";
import { setTimeout } from "node:timers/promises";
import { requireLocalDatabase } from "./local-database.cjs";

/** @param {string[]} args */
function prisma(args) {
  const result = spawnSync("prisma", args, {
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Prisma ${args.join(" ")} failed.`);
  }
}

/**
 * @param {URL} url
 * @returns {Promise<boolean>}
 */
function portIsOpen(url) {
  const defaultPort = url.protocol === "prisma+postgres:" ? 51213 : 5432;
  return new Promise((resolve) => {
    const socket = createConnection({
      host: url.hostname.replace(/^\[|\]$/g, ""),
      port: Number(url.port || defaultPort),
    });
    /** @param {boolean} connected */
    function done(connected) {
      socket.destroy();
      resolve(connected);
    }
    socket.setTimeout(250, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

/** @param {URL} url */
function usesDefaultPrismaServer(url) {
  return (
    (url.protocol === "prisma+postgres:" && url.port === "51213") ||
    (url.port === "51214" && url.pathname === "/template1")
  );
}

async function main() {
  const databaseUrl = requireLocalDatabase(process.env.DATABASE_URL);
  if (process.argv.includes("--seed-only")) {
    prisma(["generate"]);
    prisma(["db", "seed"]);
    return;
  }

  if (await portIsOpen(databaseUrl)) {
    prepareDatabase();
    return;
  }

  if (!usesDefaultPrismaServer(databaseUrl)) {
    throw new Error(
      "Start the local PostgreSQL database configured in .env.local first, or use the Prisma Postgres URLs in .env.example.",
    );
  }

  const server = spawn(
    "prisma",
    [
      "dev",
      "--name=forked-recipes",
      "--port=51213",
      "--db-port=51214",
      "--shadow-db-port=51215",
    ],
    { shell: process.platform === "win32", stdio: "inherit" },
  );
  const serverClosed = new Promise((resolve) => {
    server.once("error", resolve);
    server.once("exit", (status, signal) => {
      resolve(
        status === 0 || signal === "SIGINT"
          ? undefined
          : new Error("The local Prisma Postgres server stopped."),
      );
    });
  });

  try {
    for (let attempt = 0; attempt < 120; attempt++) {
      if (await portIsOpen(databaseUrl)) {
        prepareDatabase();
        const error = await serverClosed;
        if (error) throw error;
        return;
      }
      const closed = await Promise.race([
        serverClosed.then(
          (error) =>
            error ?? new Error("The local Prisma Postgres server stopped."),
        ),
        setTimeout(250),
      ]);
      if (closed) throw closed;
    }
    throw new Error("The local PostgreSQL database did not become ready.");
  } finally {
    server.kill();
  }
}

function prepareDatabase() {
  prisma(["migrate", "deploy"]);
  prisma(["generate"]);
  prisma(["db", "seed"]);
}

main().catch((/** @type {unknown} */ error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
