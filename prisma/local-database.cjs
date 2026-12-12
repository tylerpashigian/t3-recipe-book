/** @param {string | undefined} value */
function requireLocalDatabase(value) {
  if (!value) {
    throw new Error(
      "Set DATABASE_URL to a local PostgreSQL database in .env.local.",
    );
  }

  const url = new URL(value);
  if (
    !["postgres:", "postgresql:", "prisma+postgres:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error("This command requires a local PostgreSQL DATABASE_URL.");
  }
  return url;
}

module.exports = { requireLocalDatabase };
