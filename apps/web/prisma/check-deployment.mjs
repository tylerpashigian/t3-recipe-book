import { execFileSync } from "node:child_process";

// Vercel builds and GitHub migrations run independently. Never modify a
// database from a preview build or publish against a pending migration.
if (process.env.VERCEL === "1") {
  execFileSync("prisma", ["migrate", "status"], { stdio: "inherit" });
}
